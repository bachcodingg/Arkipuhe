"""The four recognisers compared in weeks 5 to 7. Each turns 16 kHz sound into words with a confidence from 0 to 1."""
import json
from pathlib import Path

import numpy as np


def load_letters(folder: Path) -> list[str]:
    vocabulary = json.loads((folder / "vocab.json").read_text("utf8"))
    return [c for c, _ in sorted(vocabulary.items(), key=lambda item: item[1])]


def prepare(folder: Path):
    """Aalto's large model was trained on sound with equal loudness, the small one was not. Mixing this up costs accuracy."""
    if json.loads((folder / "preprocessor_config.json").read_text())["do_normalize"]:
        return lambda sound: (sound - sound.mean()) / np.sqrt(sound.var() + 1e-7)
    return lambda sound: sound


def ctc_words(logits: np.ndarray, letters: list[str]) -> list[tuple[str, float]]:
    """Best path. A word is as sure as the average of its letters. src/listen/ctc.ts does the same on the phone."""
    shifted = np.exp(logits - logits.max(-1, keepdims=True))
    chance = shifted / shifted.sum(-1, keepdims=True)
    words, text, sure, last = [], "", [], -1
    for best, p in zip(logits.argmax(-1), chance.max(-1)):
        letter = letters[best]
        if best != last:
            if letter == "|":
                if text:
                    words.append((text, float(np.mean(sure))))
                text, sure = "", []
            elif len(letter) == 1:
                text += letter
                sure.append(p)
        last = best
    return words + ([(text, float(np.mean(sure)))] if text else [])


class AaltoTorch:
    def __init__(self, folder: Path, threads: int):
        import torch
        from transformers import Wav2Vec2ForCTC
        torch.set_num_threads(threads)
        self.torch, self.letters, self.prepare = torch, load_letters(folder), prepare(folder)
        self.model = Wav2Vec2ForCTC.from_pretrained(folder).eval()

    def __call__(self, sound: np.ndarray):
        with self.torch.inference_mode():
            return ctc_words(self.model(self.torch.from_numpy(self.prepare(sound)[None])).logits[0].numpy(), self.letters)


class AaltoOnnx:
    def __init__(self, folder: Path, threads: int, file: str = "int8.onnx"):
        import onnxruntime as ort
        options = ort.SessionOptions()
        options.intra_op_num_threads = threads
        self.letters = load_letters(folder)
        self.session = ort.InferenceSession(str(folder / file), options, providers=["CPUExecutionProvider"])

    def __call__(self, sound: np.ndarray):
        return ctc_words(self.session.run(None, {"sound": sound[None]})[0][0], self.letters)


class Parakeet:
    def __init__(self, folder: Path, threads: int):
        import sherpa_onnx
        self.recogniser = sherpa_onnx.OfflineRecognizer.from_transducer(
            encoder=str(folder / "encoder.int8.onnx"), decoder=str(folder / "decoder.int8.onnx"), joiner=str(folder / "joiner.int8.onnx"),
            tokens=str(folder / "tokens.txt"), num_threads=threads, model_type="nemo_transducer")

    def __call__(self, sound: np.ndarray):
        stream = self.recogniser.create_stream()
        stream.accept_waveform(16_000, sound)
        self.recogniser.decode_stream(stream)
        return [(w, 1.0) for w in stream.result.text.split()]


class WhisperTiny:
    def __init__(self, folder: Path, threads: int):
        import torch
        from transformers import WhisperForConditionalGeneration, WhisperProcessor
        torch.set_num_threads(threads)
        self.torch = torch
        self.processor = WhisperProcessor.from_pretrained(folder)
        self.model = WhisperForConditionalGeneration.from_pretrained(folder).eval()

    def __call__(self, sound: np.ndarray):
        x = self.processor(sound, sampling_rate=16_000, return_tensors="pt").input_features
        with self.torch.inference_mode():
            ids = self.model.generate(x, language="fi", task="transcribe", max_new_tokens=160)
        return [(w, 1.0) for w in self.processor.batch_decode(ids, skip_special_tokens=True)[0].split()]


SYSTEMS = {
    "aalto-base": lambda m, t: AaltoTorch(m / "aalto-base", t),
    "aalto-base-int8": lambda m, t: AaltoOnnx(m / "aalto-base", t),
    "aalto-large": lambda m, t: AaltoTorch(m / "aalto-large", t),
    "parakeet-v3-int8": lambda m, t: Parakeet(m / "parakeet", t),
    "whisper-tiny-fi": lambda m, t: WhisperTiny(m / "whisper-tiny", t),
}
