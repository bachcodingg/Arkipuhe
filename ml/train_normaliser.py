"""Trains the normaliser on 35 places, picks the best epoch on 5 others, and exports it for the phone.

    python train_normaliser.py DATA_FOLDER OUT_FOLDER [epochs]
"""
import json
import random
import sys
import time
from pathlib import Path

import torch
from torch import nn

from corpus import read_sentences, split_of
from normaliser_data import KEEP, UNKNOWN, pairs, tag, untag, vocabulary

MAX_CHARS = 160


class Block(nn.Module):
    """Looks at nearby letters, further apart in each block."""

    def __init__(self, size: int, apart: int):
        super().__init__()
        self.norm = nn.GroupNorm(1, size)
        self.near = nn.Conv1d(size, size, 3, padding=apart, dilation=apart)
        self.mix = nn.Conv1d(size, size, 1)
        self.drop = nn.Dropout(0.1)

    def forward(self, x):
        return x + self.mix(self.drop(torch.relu(self.near(self.norm(x)))))


class Tagger(nn.Module):
    """About 1.3 million weights. Each letter sees 30 letters to each side: a few words of context."""

    def __init__(self, chars: int, labels: int, size: int = 192):
        super().__init__()
        self.embed = nn.Embedding(chars, size, padding_idx=0)
        self.blocks = nn.Sequential(*[Block(size, apart) for apart in (1, 2, 4, 8, 1, 2, 4, 8)])
        self.out = nn.Linear(size, labels)

    def forward(self, chars):
        return self.out(self.blocks(self.embed(chars).transpose(1, 2)).transpose(1, 2))


def chunks(sentence):
    """Long stretches of speech are cut between words, as captions are."""
    words, targets, length = [], [], 0
    for s, t in zip(*pairs(sentence)):
        if words and length + len(s) > MAX_CHARS:
            yield words, targets
            words, targets, length = [], [], 0
        if len(s) <= MAX_CHARS:
            words.append(s)
            targets.append(t)
            length += len(s) + 1
    if words:
        yield words, targets


def encode(words, chars):
    return [chars.get(c, 1) for c in " ".join(words)]


def batches(items, size, device, shuffle):
    order = sorted(range(len(items)), key=lambda i: len(items[i][0]) + (random.random() * 8 if shuffle else 0))
    groups = [order[i:i + size] for i in range(0, len(order), size)]
    if shuffle:
        random.shuffle(groups)
    for group in groups:
        width = max(len(items[i][0]) for i in group)
        pad = lambda row, value: row + [value] * (width - len(row))
        yield group, torch.tensor([pad(items[i][0], 0) for i in group], device=device), \
            torch.tensor([pad(items[i][1], -100) for i in group], device=device)


def decode(words, labels):
    out, at = [], 0
    for word in words:
        out.append(untag(word, labels[at:at + len(word)]))
        at += len(word) + 1
    return out


def word_accuracy(model, rows, items, names, device):
    model.eval()
    right = total = 0
    with torch.no_grad():
        for group, x, _ in batches(items, 256, device, False):
            best = model(x).argmax(-1).tolist()
            for i, row in zip(group, best):
                words, targets = rows[i]
                out = decode(words, [names[k] for k in row])
                right += sum(a == b for a, b in zip(out, targets))
                total += len(words)
    return right / total


if __name__ == "__main__":
    data, out = Path(sys.argv[1]), Path(sys.argv[2])
    epochs = int(sys.argv[3]) if len(sys.argv) > 3 else 12
    random.seed(1)
    torch.manual_seed(1)
    device = "cuda" if torch.cuda.is_available() else "cpu"
    rows = {"train": [], "dev": []}
    for s in read_sentences(data):
        if split_of(s.place) in rows:
            rows[split_of(s.place)] += chunks(s)
    # People also say plain standard words. Without examples of them, the model "corrects" what is right.
    for _, targets in random.sample(rows["train"], int(len(rows["train"]) * 0.4)):
        words = " ".join(targets).split()
        rows["train"] += [(words[i:i + 12], words[i:i + 12]) for i in range(0, len(words), 12)]
    tagged = {k: [[t for w, g in zip(*r) for t in tag(w, g) + [KEEP]][:-1] for r in v] for k, v in rows.items()}
    names = vocabulary((t for r in tagged["train"] for t in r), 400, [KEEP, UNKNOWN])
    letters = vocabulary((c for w, _ in rows["train"] for c in " ".join(w)), 80, ["<pad>", "<unk>", " "])
    ids, chars = {n: i for i, n in enumerate(names)}, {c: i for i, c in enumerate(letters)}
    items = {k: [(encode(w, chars), [ids.get(t, 1) for t in tags]) for (w, _), tags in zip(rows[k], tagged[k])] for k in rows}
    model = Tagger(len(letters), len(names)).to(device)
    steps = epochs * (len(items["train"]) // 64 + 1)
    optimiser = torch.optim.AdamW(model.parameters(), 2e-3, weight_decay=0.01)
    schedule = torch.optim.lr_scheduler.OneCycleLR(optimiser, 3e-3, total_steps=steps)
    loss_of = nn.CrossEntropyLoss(ignore_index=-100)
    print(device, {k: len(v) for k, v in rows.items()}, len(names), "labels", sum(p.numel() for p in model.parameters()), "weights", flush=True)
    best = 0.0
    for epoch in range(epochs):
        model.train()
        started, total = time.time(), 0.0
        for count, (_, x, y) in enumerate(batches(items["train"], 64, device, True), 1):
            # Misheard or odd letters happen in real captions, so blank a few.
            x = torch.where((torch.rand_like(x, dtype=torch.float) < 0.02) & (x > 2), 1, x)
            loss = loss_of(model(x).transpose(1, 2), y)
            optimiser.zero_grad()
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 1)
            optimiser.step()
            schedule.step()
            total += loss.item()
        accuracy = word_accuracy(model, rows["dev"], items["dev"], names, device)
        print(f"epoch {epoch + 1}: loss {total / count:.4f}, dev words right {accuracy:.4f}, {time.time() - started:.0f} s", flush=True)
        if accuracy > best:
            best = accuracy
            out.mkdir(parents=True, exist_ok=True)
            torch.save(model.state_dict(), out / "normaliser.pt")
    model.load_state_dict(torch.load(out / "normaliser.pt"))
    model.cpu().eval()
    torch.onnx.export(model, torch.ones(1, 12, dtype=torch.long), str(out / "normaliser.full.onnx"), input_names=["chars"],
                      output_names=["labels"], dynamic_axes={"chars": {0: "batch", 1: "length"}, "labels": {0: "batch", 1: "length"}}, dynamo=False)
    from onnxruntime.quantization import QuantType, quantize_dynamic
    quantize_dynamic(out / "normaliser.full.onnx", out / "normaliser.onnx", weight_type=QuantType.QInt8)
    (out / "normaliser.json").write_text(json.dumps({"chars": letters, "labels": names}, ensure_ascii=False), "utf8")
    print("best", round(best, 4), "size", (out / "normaliser.onnx").stat().st_size)
