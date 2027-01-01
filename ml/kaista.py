"""Prepares the switch test: for each stretch of speech, what the phone and the server got wrong.

    python kaista.py HEARD

Writes research/kaista/segments.json, which `npm run kaista` replays.
"""
import json
import sys
from pathlib import Path

from scoring import errors

heard = Path(sys.argv[1])
read = lambda name: [json.loads(line) for line in (heard / f"{name}.jsonl").read_text("utf8").splitlines()]
speed = json.loads((heard / "speed.json").read_text())["factor"]
plain = lambda words: [w.lower() for w in words]
segments = []
for phone, server in zip(read("aalto-base-int8"), read("aalto-large"), strict=True):
    assert (phone["file"], phone["start"]) == (server["file"], server["start"])
    segments.append({
        "place": phone["file"].split("_")[1], "seconds": round(phone["end"] - phone["start"], 2), "words": len(phone["spoken"]), "sure": phone["sure"],
        "phoneErrors": errors(plain(phone["heard"]), phone["spoken"], phone["standard"]),
        "serverErrors": errors(plain(server["heard"]), server["spoken"], server["standard"])})
out = Path(__file__).parent.parent / "research" / "kaista"
out.mkdir(exist_ok=True)
(out / "segments.json").write_text(json.dumps({"serverFactor": speed["aalto-large"], "segments": segments}), "utf8")
print(len(segments), "segments")
