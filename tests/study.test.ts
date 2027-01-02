import assert from "node:assert/strict";
import { test } from "node:test";
import { HELP, keyWords, replayText } from "../src/listen/help.ts";
import { normalise } from "../src/normaliser/index.ts";
import { readBackup, type Backup } from "../src/study/backup.ts";
import { check, items } from "../src/study/content.ts";
import { addDays, day } from "../src/study/day.ts";
import { estimate, suggest } from "../src/study/level.ts";
import { answer, finish, newProgress, reviewDays, session, wordId, type Progress } from "../src/study/review.ts";
import { LEVELS, type Level, type SavedWord } from "../src/study/types.ts";

const word = (spoken: string, standard: string, sentence?: string): SavedWord => ({ spoken, standard, meaning: "x", language: "en", added: "2027-01-01", ...(sentence && { sentence }) });
const today = "2027-01-04";

test("days count over months, years and clock changes", () => {
  assert.equal(addDays("2027-12-31", 1), "2028-01-01");
  assert.equal(addDays("2027-03-27", 2), "2027-03-29");
  assert.equal(addDays("2027-10-30", 2), "2027-11-01");
  assert.equal(day(new Date(2027, 0, 5, 0, 30)), "2027-01-05");
});

test("each level gets its own daily set, and the right option is always there", () => {
  const sizes: Record<Level, number> = { A1: 5, A2: 8, B1: 11, B2: 6 };
  for (const level of LEVELS) {
    const cards = session(newProgress(), [], items, level, "vi", today);
    assert.equal(cards.length, sizes[level]);
    assert.equal(new Set(cards.map((c) => c.id)).size, cards.length);
    for (const c of cards.filter((c) => c.kind !== "speak")) {
      assert.equal(new Set(c.options).size, 3, c.id);
      assert.ok(c.right >= 0 && c.say && !c.say.includes("___"), c.id);
    }
  }
  assert.equal(session(newProgress(), [], items, "B1", "en", today).at(-1)!.kind, "speak");
});

test("the right answer is not always in the same place", () => {
  const places = new Set(LEVELS.flatMap((l) => session(newProgress(), [], items, l, "en", today).map((c) => c.right)).filter((r) => r >= 0));
  assert.equal(places.size, 3);
});

test("own words come first, in their sentence, and fill at most half", () => {
  const words = [word("kaheksalt", "kahdeksalta", "tuuksä huomen Kaheksalt"), word("oon", "olen"), ...["a", "b", "c", "d"].map((w) => word(`sana${w}`, `sana${w}`))];
  const cards = session(newProgress(), words, items, "A2", "en", today);
  assert.deepEqual(cards.map((c) => c.own), [true, true, true, true, false, false, false, false]);
  const first = cards.find((c) => c.id === "own:kaheksalt")!;
  assert.equal(first.text, "tuuksä huomen ___");
  assert.equal(first.options[first.right], "kaheksalt");
});

test("after a break, the review goes on where it stopped", () => {
  let p = newProgress();
  const cards = session(p, [], items, "A2", "en", today);
  for (const c of cards.slice(0, 5)) p = answer(p, c, true, "A2", today);
  const rest = session(p, [], items, "A2", "en", today);
  assert.equal(rest.length, 3);
  assert.ok(rest.every((c) => !cards.slice(0, 5).some((d) => d.id === c.id)));
  // A finished day can be followed by a full extra round.
  assert.equal(session(finish(p, "A2", today), [], items, "A2", "en", today).length, 8);
});

test("a right answer waits longer each time, and a wrong one comes back tomorrow", () => {
  const card = { id: "A2-01", kind: "gap" as const };
  let p = answer(newProgress(), card, true, "A2", today);
  assert.equal(p.cards["A2-01"]!.due, "2027-01-06");
  p = answer(p, card, true, "A2", "2027-01-06");
  assert.equal(p.cards["A2-01"]!.due, "2027-01-10");
  p = answer(p, card, false, "A2", "2027-01-10");
  assert.equal(p.cards["A2-01"]!.due, "2027-01-11");
  assert.ok(!session(p, [], items, "A2", "en", "2027-01-10").some((c) => c.id === "A2-01"));
  assert.ok(session(p, [], items, "A2", "en", "2027-01-11").some((c) => c.id === "A2-01"));
});

test("there is a full set every day for two months", () => {
  for (const level of LEVELS) {
    let p = newProgress(), now = today;
    const seen = new Set<string>(), size = session(p, [], items, level, "en", now).length;
    for (let i = 0; i < 60; i++, now = addDays(now, 1)) {
      const cards = session(p, [], items, level, "en", now);
      assert.equal(cards.length, size, `${level}, day ${i}`);
      for (const c of cards) { seen.add(c.id); p = answer(p, c, i % 4 !== 0, level, now); }
      p = finish(p, level, now);
    }
    assert.equal(reviewDays(p), 60);
    assert.equal(seen.size, 60, `${level} showed ${seen.size} of its items`);
  }
});

const daysOf = (scores: number[], level: Level = "A2"): Progress => ({ cards: {}, days: scores.map((right, i) => ({ date: addDays(today, i), level, answered: 10, right, finished: true })) });
const levels = { listening: "A2", reading: "A2" } as const, still = { level: "A2", shown: 0, opened: 0 } as const;

test("the app suggests moving up after 80% on three days", () => {
  assert.deepEqual(suggest(levels, daysOf([8, 9, 8]), still, today), { skill: "reading", to: "B1" });
  assert.equal(suggest(levels, daysOf([8, 7, 8]), still, today), undefined);
  assert.equal(suggest(levels, daysOf([8, 8]), still, today), undefined);
  assert.equal(suggest({ ...levels, reading: "B2" }, daysOf([9, 9, 9], "B2"), still, today), undefined);
  assert.equal(suggest(levels, daysOf([8, 9, 8]), still, today, addDays(today, 7)), undefined);
});

test("the app suggests moving down when most translations are opened", () => {
  const b1 = { listening: "B1", reading: "B1" } as const;
  assert.deepEqual(suggest(b1, newProgress(), { level: "B1", shown: 20, opened: 11 }, today), { skill: "listening", to: "A2" });
  assert.equal(suggest(b1, newProgress(), { level: "B1", shown: 20, opened: 10 }, today), undefined);
  assert.equal(suggest(b1, newProgress(), { level: "B1", shown: 5, opened: 5 }, today), undefined);
});

test("the level check is usually right and rarely far off", () => {
  let state = 11;
  const roll = () => (state = (state * 16807) % 2147483647) / 2147483647;
  const questions = check.filter((q) => q.skill === "listening");
  let exact = 0, near = 0, all = 0;
  for (const level of LEVELS) for (let i = 0; i < 1000; i++) {
    const got = estimate(questions.map((q) => ({ level: q.level, right: roll() < (LEVELS.indexOf(q.level) <= LEVELS.indexOf(level) ? 0.85 : 0.25) })));
    const off = Math.abs(LEVELS.indexOf(got) - LEVELS.indexOf(level));
    exact += Number(off === 0); near += Number(off <= 1); all++;
  }
  console.log(`level check, simulated: ${(100 * exact / all).toFixed(0)}% exact, ${(100 * near / all).toFixed(0)}% within one level`);
  assert.ok(exact / all > 0.55 && near / all > 0.9);
  assert.equal(estimate([]), "A1");
});

test("higher levels never show more help", () => {
  const help = LEVELS.map((l) => Number(HELP[l].translation) + Number(HELP[l].standard));
  assert.deepEqual(help.slice(1), [...help.slice(1)].sort((a, b) => b - a));
});

test("A1 marks at most two useful words", () => {
  const pairs = normalise("mun hammaslääkäri on huomenna kaheksalt");
  const chosen = keyWords(pairs).map((i) => pairs[i]!.spoken);
  assert.deepEqual(chosen, ["hammaslääkäri", "kaheksalt"]);
  assert.deepEqual(keyWords(normalise("joo mä oon")), []);
  assert.equal(replayText(normalise("mä oon täällä"), true), "mä, oon, täällä");
});

test("a backup survives the round trip, and other files are refused", () => {
  const good: Backup = { app: "arkipuhe", version: 1, made: today, words: [word("oon", "olen", "mä oon")], progress: answer(newProgress(), { id: wordId(word("oon", "olen")), kind: "gap" }, true, "A2", today), levels: { listening: "A2", reading: "B1" } };
  assert.deepEqual(readBackup(JSON.stringify(good)), good);
  for (const bad of ["", "{}", "null", "[1]", JSON.stringify({ ...good, levels: { listening: "C2", reading: "A1" } }), JSON.stringify({ ...good, words: [{ spoken: 1 }] })]) assert.equal(readBackup(bad), undefined, bad);
});
