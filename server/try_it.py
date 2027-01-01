"""Sends pieces of a 16 kHz mono WAV file to the laptop server and prints the words and the round trip.

    python server/try_it.py SOUND.wav [http://127.0.0.1:8000]
"""
import json
import sys
import time
import urllib.request
import wave

from main import RATE, new_ticket

url = sys.argv[2] if len(sys.argv) > 2 else "http://127.0.0.1:8000"
with wave.open(sys.argv[1]) as f:
    for length in (3, 3, 5, 5, 10):
        sound = f.readframes(length * RATE)
        request = urllib.request.Request(f"{url}/recognise", sound, {"Authorization": f"Bearer {new_ticket()}", "Content-Type": "application/octet-stream"})
        started = time.perf_counter()
        with urllib.request.urlopen(request, timeout=60) as reply:
            answer = json.load(reply)
        print(f"{length:>2} s of speech, answer after {time.perf_counter() - started:.2f} s:", " ".join(w["text"] for w in answer["words"]))
