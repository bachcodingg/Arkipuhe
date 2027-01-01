"""Samples of Spoken Finnish (Suomen kielen näytteitä), CC BY 4.0, Institute for the Languages of Finland.

The corpus is downloaded, never committed. Text comes as spoken and standard
words with sentence times. Audio is read straight out of the large zip files with
HTTP range requests, so 60 minutes cost about 300 MB instead of 24 GB.

    python corpus.py DATA_FOLDER            text only, 12 MB
    python corpus.py DATA_FOLDER --audio    also the 60 minutes of test audio
"""
import re
import struct
import sys
import time
import urllib.request
import wave
import zipfile
import zlib
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from io import BufferedReader, RawIOBase
from math import gcd
from pathlib import Path

BASE = "https://www.kielipankki.fi/download/SKN"
MINUTES = 6
RATE = 16_000


def split_of(place: int) -> str:
    """Whole places are held out, so test speakers and their dialect are never seen in training."""
    return "test" if place % 5 == 0 else "dev" if place % 10 == 3 else "train"


@dataclass
class Sentence:
    file: str
    place: int
    speaker: str
    role: str
    start: float
    duration: float
    spoken: list[str]
    standard: list[str]  # one entry per spoken word; may hold several words or none


def seconds(clock: str) -> float:
    h, m, s = clock.split(":")
    return int(h) * 3600 + int(m) * 60 + float(s)


def read_sentences(data: Path) -> list[Sentence]:
    found = []
    for path in sorted((data / "skn-vrt" / "vrt").glob("*.vrt")):
        place = int(path.name[3:5])
        speaker = role = ""
        for line in path.read_text("utf8").splitlines():
            if line.startswith("<paragraph"):
                attributes = dict(re.findall(r'(\w+)="(.*?)"', line))
                speaker, role = attributes["speaker"], attributes["role"]
            elif line.startswith("<sentence"):
                attributes = dict(re.findall(r'(\w+)="(.*?)"', line))
                current = Sentence(path.stem, place, speaker, role, seconds(attributes["beg"]),
                                   float(attributes["duration"].split()[0]), [], [])
            elif line.startswith("</sentence"):
                if current.spoken:
                    found.append(current)
            elif not line.startswith("<"):
                standard, _, spoken = line.split("\t")[:3]
                current.spoken.append(spoken)
                current.standard.append(standard)
    return found


class Remote(RawIOBase):
    """A file on the web that zipfile can seek in."""

    def __init__(self, url: str):
        self.url, self.at = url, 0
        with self.get(0, 0) as reply:
            if reply.status != 206:
                raise OSError("server does not support range requests")
            self.size = int(reply.headers["Content-Range"].split("/")[1])

    def get(self, first: int, last: int):
        return urllib.request.urlopen(urllib.request.Request(self.url, headers={"Range": f"bytes={first}-{last}"}), timeout=60)

    def seekable(self): return True
    def readable(self): return True
    def tell(self): return self.at

    def seek(self, offset, whence=0):
        self.at = offset + (0, self.at, self.size)[whence]
        return self.at

    def readinto(self, buffer):
        if self.at >= self.size:
            return 0
        with self.get(self.at, min(self.at + len(buffer), self.size) - 1) as reply:
            data = reply.read()
        buffer[:len(data)] = data
        self.at += len(data)
        return len(data)


def fetch_audio(place: int, data: Path) -> str:
    """Saves the first minutes of one recording as 16 kHz mono."""
    import numpy as np
    from scipy.signal import resample_poly
    existing = list((data / "audio").glob(f"SKN{place:02}a_*.wav"))
    if existing:
        return existing[0].name
    first = (place - 1) // 10 * 10 + 1
    remote = Remote(f"{BASE}/skn_{first:02}-{first + 9:02}.zip")
    archive = zipfile.ZipFile(BufferedReader(remote, 1 << 20))
    entry = next(i for i in archive.infolist() if re.search(rf"/SKN{place:02}a_\w+\.wav$", i.filename))
    with remote.get(entry.header_offset, entry.header_offset + 29) as reply:
        name, extra = struct.unpack("<26xHH", reply.read())
    start = entry.header_offset + 30 + name + extra
    unpack, raw = zlib.decompressobj(-15), b""
    with remote.get(start, start + entry.compress_size - 1) as reply:
        raw = unpack.decompress(reply.read(1 << 16))
        channels, rate, _, _, bits = struct.unpack_from("<HIIHH", raw, raw.index(b"fmt ") + 10)
        header = raw.index(b"data") + 8
        need = header + MINUTES * 60 * rate * channels * bits // 8
        while len(raw) < need:
            raw += unpack.decompress(reply.read(1 << 20))
    if bits != 16:
        raise ValueError(f"{entry.filename}: {bits} bits")
    sound = np.frombuffer(raw[header:need], dtype=np.int16).reshape(-1, channels).mean(1)
    common = gcd(rate, RATE)
    sound = resample_poly(sound, RATE // common, rate // common).clip(-32768, 32767).astype(np.int16)
    out = data / "audio" / Path(entry.filename).name
    with wave.open(str(out), "wb") as f:
        f.setparams((1, 2, RATE, 0, "NONE", ""))
        f.writeframes(sound.tobytes())
    return out.name


def patiently(place: int, data: Path, tries: int = 4) -> str:
    for left in range(tries, 0, -1):
        try:
            return fetch_audio(place, data)
        except OSError as problem:
            if left == 1:
                raise
            print(f"place {place}: {problem}, trying again", flush=True)
            time.sleep(5)
    raise AssertionError


if __name__ == "__main__":
    data = Path(sys.argv[1])
    (data / "audio").mkdir(parents=True, exist_ok=True)
    if not (data / "skn-vrt").exists():
        urllib.request.urlretrieve(f"{BASE}/skn-vrt/skn-vrt.zip", data / "skn-vrt.zip")
        zipfile.ZipFile(data / "skn-vrt.zip").extractall(data)
    sentences = read_sentences(data)
    for split in ("train", "dev", "test"):
        part = [s for s in sentences if split_of(s.place) == split]
        print(split, len({s.place for s in part}), "places", len(part), "sentences", sum(len(s.spoken) for s in part), "tokens")
    if "--audio" in sys.argv:
        # The server drops connections when asked for too much at once.
        with ThreadPoolExecutor(3) as pool:
            for name in pool.map(lambda p: patiently(p, data), range(5, 51, 5)):
                print(name, flush=True)
