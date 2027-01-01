"""Kaista's server side, for tests with a laptop: recognises the seconds the phone was unsure about.

    uvicorn main:app --app-dir server            only this computer can reach it
    python server/try_it.py SOUND.wav            sends a few pieces and times them

Set KAISTA_MODEL to the folder of Aalto's large model and KAISTA_SECRET to any long text.
Sound is held in memory for one request and never saved or logged. Before anyone else uses
this, it needs HTTPS and real accounts: that is the paid version, weeks 23 to 26.
"""
import base64
import hashlib
import hmac
import os
import sys
import time
from pathlib import Path

import numpy as np
from fastapi import Depends, FastAPI, Header, HTTPException, Request
from starlette.concurrency import run_in_threadpool

sys.path.insert(0, str(Path(__file__).parent.parent / "ml"))
RATE, LONGEST, LIFETIME = 16_000, 15, 600
app = FastAPI(title="Kaista")
model = None


def secret() -> bytes:
    value = os.environ.get("KAISTA_SECRET", "")
    if len(value) < 16:
        raise RuntimeError("Set KAISTA_SECRET to at least 16 characters")
    return value.encode()


def sign(expires: int) -> str:
    return base64.urlsafe_b64encode(hmac.new(secret(), str(expires).encode(), hashlib.sha256).digest()).decode().rstrip("=")


def new_ticket(now: float | None = None) -> str:
    expires = int(now or time.time()) + LIFETIME
    return f"{expires}.{sign(expires)}"


def check_ticket(authorization: str = Header("")) -> None:
    """Tickets last ten minutes, so the app never holds a permanent key."""
    expires, _, signature = authorization.removeprefix("Bearer ").partition(".")
    if not (expires.isascii() and expires.isdigit() and hmac.compare_digest(signature.encode(), sign(int(expires)).encode()) and int(expires) > time.time()):
        raise HTTPException(401, "The ticket is missing, wrong or too old")


def recogniser():
    global model
    if model is None:
        from recognisers import AaltoTorch
        model = AaltoTorch(Path(os.environ["KAISTA_MODEL"]), int(os.environ.get("KAISTA_THREADS", "6")))
    return model


@app.post("/recognise", dependencies=[Depends(check_ticket)])
async def recognise(request: Request):
    """Body: 16-bit little-endian mono sound at 16 kHz, 0.2 to 15 seconds."""
    sound = bytearray()
    async for piece in request.stream():
        sound += piece
        if len(sound) > LONGEST * RATE * 2:
            raise HTTPException(413, f"At most {LONGEST} seconds")
    if len(sound) < RATE * 2 // 5 or len(sound) % 2:
        raise HTTPException(422, "Too short, or not 16-bit sound")
    samples = np.frombuffer(bytes(sound), "<i2").astype(np.float32) / 32768
    started = time.perf_counter()
    words = await run_in_threadpool(recogniser(), samples)
    return {"words": [{"text": w, "sure": round(float(s), 3)} for w, s in words], "took": round(time.perf_counter() - started, 3)}
