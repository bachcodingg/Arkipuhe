import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { LANGUAGES } from "../src/help/explain.ts";
import { build } from "../src/study/build.ts";
import { check, items, situations } from "../src/study/content.ts";
import { why } from "../src/study/grammar.ts";
import { numbered, sheet } from "../src/study/sheet.ts";
import { LEVELS, type Texts } from "../src/study/types.ts";

const full = (texts: Texts) => LANGUAGES.every((l) => texts[l].trim());

test("content.ts matches the tables", () =>
  assert.equal(readFileSync(new URL("../src/study/content.ts", import.meta.url), "utf8").replaceAll("\r\n", "\n"), build()));

test("20 situations with 10 different sentences each", () => {
  assert.equal(situations.length, 20);
  for (const s of situations) {
    assert.equal(new Set(s.sentences.map((x) => x.spoken)).size, 10, s.id);
    assert.ok(full(s.title) && s.sentences.every((x) => x.spoken && x.standard && full(x.meaning)), s.id);
  }
});

test("60 items for each level, each with one right answer", () => {
  assert.equal(new Set(items.map((i) => i.id)).size, 240);
  assert.equal(new Set(items.map((i) => i.text + i.answer)).size, 240);
  for (const level of LEVELS) assert.equal(items.filter((i) => i.level === level).length, 60);
  for (const i of items) {
    assert.ok(full(i.meaning), i.id);
    assert.equal(i.text.split("___").length, i.kind === "gap" ? 2 : 1, i.id);
    if (i.kind === "gap" || i.kind === "summary") assert.equal(new Set([i.answer, ...i.wrong]).size, 3, i.id);
    if (i.kind === "gap") for (const l of LANGUAGES) assert.ok(why(i.why, l), `${i.id}: no explanation called ${i.why}`);
  }
});

test("words with the same topic have different meanings, so only one option is right", () => {
  for (const l of LANGUAGES) for (const group of Map.groupBy(items.filter((i) => i.kind === "word"), (i) => i.topic).values()) {
    assert.equal(new Set(group.map((i) => i.meaning[l])).size, group.length, `${group[0]!.topic} in ${l}`);
  }
});

test("the level check has 10 listening and 10 reading questions over all levels", () => {
  for (const skill of ["listening", "reading"]) {
    const part = check.filter((q) => q.skill === skill);
    assert.deepEqual(LEVELS.map((l) => part.filter((q) => q.level === l).length), [2, 3, 3, 2]);
  }
  for (const q of check) for (const l of LANGUAGES) assert.equal(new Set(q.options.map((o) => o[l])).size, 3, q.text);
});

test("the sheet for the Finnish speaker shows all items and never our level", () => {
  assert.equal(new Set(numbered().map((n) => n.item.id)).size, 240);
  const text = sheet();
  assert.ok(!/\b(A1|A2|B1|B2)\b/.test(text));
  // Runs of one level would give it away.
  const order = numbered().map((n) => n.item.level), runs = order.filter((l, i) => l !== order[i - 1]).length;
  assert.ok(runs > 120, `${runs} runs`);
});
