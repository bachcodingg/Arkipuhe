"""Word errors for dialect speech, where more than one spelling is right, and intervals over places."""
import random


def same(heard: str, spoken: str, standard: str) -> bool:
    """Right if the word matches what was said or its standard form.

    The corpus writes the sound that links two words, as in "tulluv vetämään". Recognisers
    write "tullu" there, so one final consonant may be missing or differ.
    """
    if heard in (spoken, standard, standard.replace(" ", "")):
        return True
    return len(heard) > 2 and spoken[:-1] == heard and spoken[-1] not in "aeiouyäö"


def errors(heard: list[str], spoken: list[str], standard: list[str]) -> int:
    """Fewest wrong, missing and extra words."""
    n, m = len(heard), len(spoken)
    cost = [list(range(m + 1))] + [[i] + [0] * m for i in range(1, n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            miss = 0 if same(heard[i - 1], spoken[j - 1], standard[j - 1]) else 1
            cost[i][j] = min(cost[i - 1][j - 1] + miss, cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    return cost[n][m]


def right_words(heard: list[str], spoken: list[str], standard: list[str]) -> list[bool]:
    """For each heard word, whether it was right. Used to check the confidence."""
    n, m = len(heard), len(spoken)
    cost = [list(range(m + 1))] + [[i] + [0] * m for i in range(1, n + 1)]
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            miss = 0 if same(heard[i - 1], spoken[j - 1], standard[j - 1]) else 1
            cost[i][j] = min(cost[i - 1][j - 1] + miss, cost[i - 1][j] + 1, cost[i][j - 1] + 1)
    marks, i, j = [False] * n, n, m
    while i and j:
        ok = same(heard[i - 1], spoken[j - 1], standard[j - 1])
        if cost[i][j] == cost[i - 1][j - 1] + (0 if ok else 1):
            marks[i - 1] = ok
            i, j = i - 1, j - 1
        elif cost[i][j] == cost[i - 1][j] + 1:
            i -= 1
        else:
            j -= 1
    return marks


def over_places(groups: dict, statistic, rounds: int = 1000) -> tuple[float, float]:
    """95% bootstrap interval that redraws whole places, since one speaker's errors go together."""
    dice, names = random.Random(1), sorted(groups)
    values = sorted(statistic([groups[name] for name in dice.choices(names, k=len(names))]) for _ in range(rounds))
    return values[int(rounds * 0.025)], values[int(rounds * 0.975) - 1]
