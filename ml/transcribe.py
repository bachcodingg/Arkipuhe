"""Runs one recogniser over the test audio and saves what it heard.

    python transcribe.py SYSTEM DATA MODELS OUT [threads]

Accuracy runs may share the processor. Use speed.py for timings.
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

from corpus import MINUTES, read_sentences, split_of
from normaliser_data import pairs
from recognisers import SYSTEMS

LONGEST = 15.0


def segments(data: Path):
    """Joins neighbouring sentences into stretches of at most 15 seconds, about what a caption window holds."""
    audio = {p.stem: p for p in (data / "audio").glob("*.wav")}
    group = []

    def close():
        first, last = group[0], group[-1]
        spoken, standard = [], []
        for s in group:
            a, b = pairs(s)
            spoken += a
            standard += b
        return {"file": first.file, "start": round(first.start, 2), "end": round(last.start + last.duration, 2), "spoken": spoken, "standard": standard}

    for s in read_sentences(data):
        if split_of(s.place) != "test" or s.file not in audio or s.start + s.duration > MINUTES * 60 or s.duration > LONGEST:
            continue
        if group and (s.file != group[0].file or s.start + s.duration - group[0].start > LONGEST or s.start - group[-1].start - group[-1].duration > 2):
            yield close()
            group = []
        group.append(s)
    if group:
        yield close()


def sound_of(data: Path, file: str) -> np.ndarray:
    with wave.open(str(data / "audio" / f"{file}.wav")) as f:
        return np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768


if __name__ == "__main__":
    name, data, models, out = sys.argv[1], *map(Path, sys.argv[2:5])
    recognise = SYSTEMS[name](models, int(sys.argv[5]) if len(sys.argv) > 5 else 4)
    out.mkdir(parents=True, exist_ok=True)
    path = out / f"{name}.jsonl"
    done = len(path.read_text("utf8").splitlines()) if path.exists() else 0
    todo = [s for s in segments(data) if s["spoken"]]
    sounds, minutes = {}, 0.0
    # Saved line by line, so a stopped run carries on where it was.
    with path.open("a", encoding="utf8", newline="\n") as f:
        for s in todo[done:]:
            sound = sounds.setdefault(s["file"], sound_of(data, s["file"]))
            heard = recognise(sound[int(s["start"] * 16_000):int((s["end"] + 0.1) * 16_000)])
            f.write(json.dumps({**s, "heard": [w for w, _ in heard], "sure": [round(c, 3) for _, c in heard]}, ensure_ascii=False) + "\n")
            f.flush()
            minutes += (s["end"] - s["start"]) / 60
    print(name, len(todo), "segments,", round(minutes, 1), "minutes this time", flush=True)
