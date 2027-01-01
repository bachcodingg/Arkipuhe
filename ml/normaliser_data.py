"""Turns word pairs into one label per character: what that character becomes in standard Finnish."""
import re
from collections import Counter

from corpus import Sentence

KEEP, UNKNOWN = "=", "<unk>"


def clean(word: str) -> str:
    return re.sub(r"[^\w' ]|_", "", word.replace("-", " ").lower()).strip()


def pairs(sentence: Sentence) -> tuple[list[str], list[str]]:
    """Lower-case words, as a recogniser gives them. Drops punctuation and words that were broken off."""
    spoken, standard = [], []
    for s, t in zip(sentence.spoken, sentence.standard):
        s2, t2 = clean(s).replace(" ", ""), " ".join(clean(t).split())
        if s2 and t2 and not s.endswith("-"):
            spoken.append(s2)
            standard.append(t2)
    return spoken, standard


def tag(spoken: str, standard: str) -> list[str]:
    """Cheapest edit script, with inserted letters attached to the character before them."""
    n, m = len(spoken), len(standard)
    cost = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        for j in range(m + 1):
            if i == 0 or j == 0:
                cost[i][j] = i + j
            else:
                change = 0 if spoken[i - 1] == standard[j - 1] else 1.5
                cost[i][j] = min(cost[i - 1][j - 1] + change, cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    labels = [""] * n
    i, j, waiting = n, m, ""
    while i or j:
        change = 0 if i and j and spoken[i - 1] == standard[j - 1] else 1.5
        if i and j and cost[i][j] == cost[i - 1][j - 1] + change:
            labels[i - 1], waiting = standard[j - 1] + waiting, ""
            i, j = i - 1, j - 1
        elif j and cost[i][j] == cost[i][j - 1] + 1:
            waiting = standard[j - 1] + waiting
            j -= 1
        else:
            labels[i - 1], waiting = waiting, ""
            i -= 1
    labels[0] = waiting + labels[0]
    return [KEEP if label == c else label for label, c in zip(labels, spoken)]


def untag(spoken: str, labels: list[str]) -> str:
    return "".join(c if label in (KEEP, UNKNOWN) else label for c, label in zip(spoken, labels))


def vocabulary(items, limit: int, first: list[str]) -> list[str]:
    return first + [item for item, _ in Counter(items).most_common(limit) if item not in first]
