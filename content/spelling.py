"""Looks up every standard Finnish word in Voikko, a Finnish spell checker, and lists the unknown ones.

    python3 content/spelling.py        needs: apt install python3-libvoikko voikko-fi

It finds typing mistakes and wrong endings. It cannot tell whether a sentence sounds natural.
"""
import csv
import re
import sys
from pathlib import Path

from libvoikko import Voikko

voikko, unknown, count = Voikko("fi"), [], 0
KNOWN = {"Kela", "Migri", "Plussa", "Wilma", "Pasila", "Joensuu", "roskis", "tiedoksisaannista"}
SHORT = {"ma", "pe"}
for name, column in [("prepare", "standard"), ("items", "standard"), ("check", "text")]:
    for row in csv.DictReader((Path(__file__).parent / f"{name}.tsv").open(encoding="utf8"), delimiter="\t", quoting=csv.QUOTE_NONE):
        if name == "check" and row["skill"] == "listening":
            continue  # written as spoken
        for word in re.findall(r"[^\W\d_]+(?:[-'][^\W\d_]+)*", row[column]):
            count += 1
            if not voikko.spell(word) and word not in SHORT and not any(word.startswith(k) for k in KNOWN):
                unknown.append(f"{name}: {word}  in  {row[column]}")
print(f"{count} words, {len(unknown)} unknown")
print("\n".join(unknown))
sys.exit(bool(unknown))
