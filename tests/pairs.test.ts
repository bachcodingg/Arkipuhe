import assert from "node:assert/strict";
import { test } from "node:test";
import { toPairs } from "../src/listen/pairs.ts";

// Labels: 1 turns the letter into "x", 0 keeps it.
const alphabet = { chars: ["<pad>", "<unk>", " "], labels: ["=", "x"] };
const hear = (text: string, sure = 1) => text.split(" ").map((word) => ({ text: word, sure }));
const model = (best: number[], chance: number) => ({ best, chance: best.map(() => chance) });

test("a rule beats the model, so the word can be explained", () => {
  const [pair] = toPairs(hear("oon"), model([1, 0, 0], 0.99), alphabet);
  assert.deepEqual([pair!.standard, pair!.rules], ["olen", ["word"]]);
});

test("a sure model changes a word no rule knows", () => {
  const [pair] = toPairs(hear("talo"), model([1, 0, 0, 0], 0.9), alphabet);
  assert.deepEqual([pair!.standard, pair!.changed, pair!.unsure, pair!.rules], ["xalo", true, false, ["learned"]]);
});

test("an unsure model changes nothing, but the word is marked", () => {
  const [pair] = toPairs(hear("kokous"), model([1, 0, 0, 0, 0, 0], 0.44), alphabet);
  assert.deepEqual([pair!.standard, pair!.changed, pair!.unsure], ["kokous", false, true]);
});

test("an unsure model that agrees leaves no mark", () =>
  assert.equal(toPairs(hear("kokous"), model([0, 0, 0, 0, 0, 0], 0.44), alphabet)[0]!.unsure, false));

test("a badly heard word is marked whatever the model says", () =>
  assert.equal(toPairs(hear("oon", 0.4), model([0, 0, 0], 0.99), alphabet)[0]!.unsure, true));
