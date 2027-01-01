"""Turns Aalto's base model into one int8 ONNX file for the phone.

    python export_recogniser.py MODEL_FOLDER
"""
import sys
from pathlib import Path

import torch
from onnxruntime.quantization import QuantType, quantize_dynamic
from transformers import Wav2Vec2ForCTC


class Logits(torch.nn.Module):
    def __init__(self, model):
        super().__init__()
        self.model = model

    def forward(self, sound):
        return self.model(sound).logits


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    model = Wav2Vec2ForCTC.from_pretrained(folder, attn_implementation="eager").eval()
    full = folder / "full.onnx"
    torch.onnx.export(Logits(model), torch.randn(1, 32_000), str(full), input_names=["sound"], output_names=["logits"],
                      dynamic_axes={"sound": {1: "samples"}, "logits": {1: "frames"}}, opset_version=17, dynamo=False)
    # Only the large matrix products shrink. Quantised convolutions are slow on phones and hurt accuracy.
    # Without reduce_range, per-channel weights overflow on many x86 chips and the model hears nothing.
    quantize_dynamic(full, folder / "int8.onnx", weight_type=QuantType.QInt8, per_channel=True, reduce_range=True, op_types_to_quantize=["MatMul"])
    full.unlink()
    print("int8.onnx", (folder / "int8.onnx").stat().st_size // 1_000_000, "MB")
