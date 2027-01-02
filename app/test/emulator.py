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


def scroll_to(pattern):
    """Looks further down the page, for screens longer than the phone."""
    for _ in range(12):
        if any(re.search(pattern, label(n)) for n in nodes()):
            return
        adb("shell", "input", "swipe", "540", "1500", "540", "800", "300")
        time.sleep(0.7)
    shot("failed")
    raise SystemExit(f"Not on the page: {pattern}")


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
    find("How much Finnish")
    shot("2-level")
    tap("^Use A2$")
    find("needs your microphone")
    shot("2-microphone")
    tap("Allow the microphone")
    tap("(?i)while using the app")
    find("Daily review")
    shot("3-today")
    tap("^Listen now$")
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

    # The same conversation at the other levels.
    for level in ("A1", "B1", "B2"):
        tap("^Me$")
        tap(f"^Captions, {level}")
        tap("^Listen$")
        find("^(Show translation|Show help)$" if level != "A1" else "kuulkaa|puhutaan|laskiaise", 60)
        time.sleep(6)
        shot(f"9-listen-{level}")
    if translated:
        tap("^Me$")
        tap("^Captions, B2")
        tap("^Listen$")
        tap("^Show help$", 60)
        shot("9-listen-B2-help")

    tap("^Words$")
    find("Review days: 0")
    shot("10-words")
    tap("^Today$")
    tap("^Choose an event$")
    tap("^Dentist$")
    tap("^Tomorrow$")
    find("Your next event")
    shot("11-today-event")
    tap("^Prepare, 3 min$")
    find("Sattuuks")
    shot("12-prepare")
    adb("shell", "input", "keyevent", "BACK")
    find("Your next event")

    scroll_to("^Start$")
    tap("^Start$")
    for card in range(1, 9):
        find(f"^{card} / 8$")
        seen = [label(n) for n in nodes() if label(n)]
        options = seen[seen.index("Which word is missing?") + 1:]
        if card == 1:
            shot("13-review")
        tap(f"^{re.escape(options[0])}$")
        find("^(Right\\.|The answer was)")
        if card == 1:
            shot("14-answer")
        scroll_to("^Continue$")
        tap("^Continue$")
    find("Done for today")
    shot("15-done")
    tap("^Back$")

    tap("^Me$")
    shot("16-me")
    scroll_to("^Start the check$")
    tap("^Start the check$")
    find("^1 / ")
    voice = "20" in label(find("^1 / "))
    print(f"Finnish voice on this emulator: {voice}")
    shot("17-check")
    while not any("Our estimate" in label(n) for n in nodes()):
        scroll_to("^I don't know$|Our estimate")
        if any("I don't know" == label(n) for n in nodes()):
            tap("^I don't know$")
    shot("18-estimate")
    find("Captions: A1")
    tap("^Use these levels$")
    scroll_to("^Save a backup$")
    tap("^Save a backup$")
    time.sleep(3)
    shot("19-backup")
    adb("shell", "input", "keyevent", "BACK")

    # Everything must still be there after a restart, and readable at double text size.
    adb("shell", "am", "force-stop", APP)
    adb("shell", "settings", "put", "system", "font_scale", "2.0")
    adb("shell", "am", "start", "-W", "-n", f"{APP}/.MainActivity")
    find("Your next event", 60)
    shot("20-today-large")
    tap("^Words$")
    find("Review days: 1")
    shot("21-words-large")
    tap("^Me$")
    shot("22-me-large")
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
