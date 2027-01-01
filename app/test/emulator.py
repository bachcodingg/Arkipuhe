"""Walks through the app on an emulator with recorded speech and saves screenshots.

    python emulator.py APK TEST.pcm OUT

The app plays TEST.pcm in place of the microphone, at real speed.
"""
import re
import subprocess
import sys
import time
import xml.etree.ElementTree as ET
from pathlib import Path

apk, sound, out = sys.argv[1], sys.argv[2], Path(sys.argv[3])
out.mkdir(parents=True, exist_ok=True)
APP = "fi.arkipuhe"


def adb(*words, check=True):
    return subprocess.run(["adb", *words], capture_output=True, check=check, timeout=180).stdout


def nodes():
    for _ in range(5):
        raw = adb("exec-out", "uiautomator", "dump", "/dev/tty", check=False).decode("utf8", "replace")
        if "<hierarchy" in raw:
            return list(ET.fromstring(raw[raw.index("<hierarchy"):raw.rindex("</hierarchy>") + 12]).iter("node"))
        time.sleep(1)
    return []


def label(node):
    return node.get("content-desc") or node.get("text") or ""


def find(pattern, wait=30):
    end = time.time() + wait
    while time.time() < end:
        if not adb("shell", "pidof", APP, check=False).strip():
            time.sleep(3)
            break
        seen = nodes()
        for node in seen:
            if re.search(pattern, label(node)):
                return node
        if any("isn't responding" in label(n) for n in seen) and not any("Arkipuhe isn't" in label(n) for n in seen):
            tap("^Wait$", 5)
        time.sleep(1)
    shot("failed")
    raise SystemExit(f"Not on the screen after {wait} s: {pattern}\nSeen: {[label(n) for n in nodes() if label(n)]}")


def tap(pattern, wait=30):
    x1, y1, x2, y2 = map(int, re.findall(r"\d+", find(pattern, wait).get("bounds")))
    adb("shell", "input", "tap", str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(1.5)


def shot(name):
    (out / f"{name}.png").write_bytes(adb("exec-out", "screencap", "-p"))


adb("install", "-r", apk)
adb("shell", "mkdir", "-p", f"/sdcard/Android/data/{APP}/files")
adb("push", sound, f"/sdcard/Android/data/{APP}/files/test.pcm")
# The launcher is slow on a fresh emulator, and its "isn't responding" box would cover the app.
adb("shell", "settings", "put", "global", "hide_error_dialogs", "1")
adb("shell", "am", "broadcast", "-a", "android.intent.action.CLOSE_SYSTEM_DIALOGS", check=False)
adb("logcat", "-c")
try:
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")
    find("Choose your language", 90)
    shot("1-language")
    tap("^Continue$")
    find("needs your microphone")
    shot("2-microphone")
    tap("Allow the microphone")
    tap("(?i)while using the app")
    started = time.time()
    find(", standard ", 120)
    print(f"First caption on the emulator {time.time() - started:.0f} s after the permission, with the models loading")
    shot("3-listen")
    translated = False
    for attempt in range(2):
        tap("^Download$", 10)
        end = time.time() + 90
        while time.time() < end:
            seen = [label(n) for n in nodes()]
            if seen and not any("Translation is not on this phone" in text for text in seen):
                translated = True
                break
            if any("The download stopped" in text for text in seen):
                break
            time.sleep(2)
        print(f"Translation download, attempt {attempt + 1}: {'done' if translated else 'failed'}")
        if translated:
            break
    time.sleep(15)
    shot("4-translation")
    tap("^Pause$")
    shot("5-paused")
    tap(", standard ")
    find("You heard")
    time.sleep(3)
    shot("6-word")
    tap("^Save to my words$")
    find("Saved to your words")
    shot("7-saved")
    tap("^Close$")
    tap("^Text size$")
    shot("8-larger")
    if not translated:
        raise SystemExit("Everything else passed, but the translation did not download")
    print("All steps passed")
finally:
    print(adb("logcat", "-d", "-s", "Arkipuhe:*", check=False).decode("utf8", "replace")[:4000])
    crash = adb("logcat", "-b", "crash", "-d", check=False).decode("utf8", "replace")
    (out / "crash.txt").write_text(crash, "utf8")
    if APP in crash:
        print("The app crashed:\n" + crash[:6000])
    (out / "log.txt").write_bytes(adb("logcat", "-d", "-v", "time", "*:W", check=False)[-2_000_000:])
