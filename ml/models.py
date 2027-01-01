"""Downloads the recognisers that are compared.

    python models.py MODELS aalto-base [more names]
"""
import sys
import urllib.request
from pathlib import Path

HUB = "https://huggingface.co"
CTC = ["model.safetensors", "config.json", "vocab.json", "preprocessor_config.json"]
SOURCES = {
    "aalto-base": ("GetmanY1/wav2vec2-base-fi-lp-cont-pt-1500h", CTC),  # Apache 2.0
    "aalto-large": ("GetmanY1/wav2vec2-large-fi-lp-cont-pt-1500h", CTC),  # Apache 2.0
    "parakeet": ("csukuangfj/sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8", ["encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt"]),  # CC BY 4.0
    "whisper-tiny": ("Finnish-NLP/whisper-tiny-finnish", ["model.safetensors", "config.json", "generation_config.json", "preprocessor_config.json", "tokenizer.json", "tokenizer_config.json", "vocab.json", "merges.txt", "normalizer.json", "added_tokens.json", "special_tokens_map.json"]),  # Apache 2.0
}

if __name__ == "__main__":
    for name in sys.argv[2:]:
        repo, files = SOURCES[name]
        folder = Path(sys.argv[1]) / name
        folder.mkdir(parents=True, exist_ok=True)
        for file in files:
            if not (folder / file).exists():
                urllib.request.urlretrieve(f"{HUB}/{repo}/resolve/main/{file}", folder / (file + ".part"))
                (folder / (file + ".part")).rename(folder / file)
        print(name, "ready")
