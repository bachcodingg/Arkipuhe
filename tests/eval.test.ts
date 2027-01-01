import assert from "node:assert/strict";
import { test } from "node:test";
import { LEVELS, loadSentences } from "../src/eval/dataset.ts";
import { interval, score, wordErrors } from "../src/eval/metrics.ts";

const sentences = loadSentences();

test("the dataset has 100 unique sentences, 25 per level, 60 dev and 40 test", () => {
  assert.equal(new Set(sentences.map((s) => s.id)).size, 100);
  assert.equal(new Set(sentences.map((s) => s.spoken)).size, 100);
  for (const level of LEVELS) assert.equal(sentences.filter((s) => s.level === level).length, 25);
  assert.equal(sentences.filter((s) => s.split === "dev").length, 60);
  assert.equal(sentences.filter((s) => s.split === "test").length, 40);
});

test("every row has text and a source", () => {
  for (const s of sentences) assert.ok(s.spoken && s.standard && s.english && s.source, s.id);
});

test("word errors ignore case and punctuation", () => {
  assert.deepEqual(wordErrors("Tuletko sinä?", "tuletko sinä"), { errors: 0, words: 2 });
  assert.deepEqual(wordErrors("a b c", "a x c d"), { errors: 2, words: 3 });
  assert.deepEqual(wordErrors("a b", ""), { errors: 2, words: 2 });
});

test("score and interval", () => {
  assert.deepEqual(score([{ reference: "a b", output: "a b" }, { reference: "a b", output: "a c" }]), { wer: 0.25, exact: 0.5 });
  assert.deepEqual(interval([1, 1, 1], (x) => x[0]!), [1, 1]);
});
