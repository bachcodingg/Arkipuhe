"""Times each recogniser alone on one minute of speech, with 4 threads like a phone's fast cores. Run nothing else meanwhile.

    python speed.py DATA MODELS OUT
"""
import json
import sys
import time
from pathlib import Path

from recognisers import SYSTEMS
from transcribe import segments, sound_of

data, models, out = map(Path, sys.argv[1:4])
chosen, total = [], 0.0
for s in segments(data):
    if s["end"] - s["start"] > 4 and total < 60:
        chosen.append(sound_of(data, s["file"])[int(s["start"] * 16_000):int(s["end"] * 16_000)])
        total += s["end"] - s["start"]
factors = {}
for name, load in SYSTEMS.items():
    recognise = load(models, 4)
    recognise(chosen[0])
    started = time.perf_counter()
    for sound in chosen:
        recognise(sound)
    factors[name] = round((time.perf_counter() - started) / total, 4)
    print(name, factors[name], flush=True)
(out / "speed.json").write_text(json.dumps({"seconds": round(total, 1), "factor": factors}, indent=1))
