import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { explain, LANGUAGES, RULES } from "../src/help/explain.ts";
import { askServer, Delay } from "../src/kaista/switch.ts";
import { decode, encode } from "../src/normaliser/learned.ts";
import { normalise } from "../src/normaliser/index.ts";

test("every rule of the normaliser has an explanation in every language", () => {
  const source = readFileSync(new URL("../src/normaliser/index.ts", import.meta.url), "utf8");
  const names = [...source.matchAll(/rules: \["([^\]]+)"\]/g)].flatMap((m) => m[1]!.split(/",\s*"/));
  const sounds = [...source.matchAll(/^ {2}\["([^"]+)", \(w\)/gm)].map((m) => m[1]!);
  assert.ok(names.length > 5 && sounds.length > 5);
  for (const name of [...names, ...sounds]) for (const l of LANGUAGES) assert.ok(RULES[name]?.[l], `${name} in ${l}`);
});

test("explains a changed word, and nothing else", () => {
  const [changed, same] = normalise("kaheksalt kotona") as [never, never];
  assert.match(explain(changed, "en")!, /last a or ä.*d disappears/);
  assert.equal(explain(same, "en"), undefined);
  assert.equal(explain({ changed: true, rules: [] }, "vi"), RULES.learned!.vi);
});

test("learned labels go back to the right words", () => {
  const alphabet = { chars: ["<pad>", "<unk>", " ", "m", "ä", "o", "n"], labels: ["=", "<unk>", "min", "ol", "e", ""] };
  assert.deepEqual(encode(["mä", "oox"], alphabet), [3, 4, 2, 5, 5, 1]);
  const guesses = decode(["mä", "oon"], { best: [2, 0, 0, 3, 4, 0], chance: [0.9, 1, 1, 0.8, 0.7, 1] }, alphabet);
  assert.deepEqual(guesses, [{ standard: "minä", sure: 0.9 }, { standard: "olen", sure: 0.7 }]);
});

const limits = { sure: 0.7, delay: 1 };
test("private mode never asks the server, whatever the rule", () => {
  for (const rule of ["phone", "server", "delay", "delay+confidence"] as const)
    assert.equal(askServer(rule, { privateMode: true, sure: [0.1], delay: 0 }, limits), false);
});

test("the switch asks only when unsure and quick", () => {
  const ask = (sure: number[], delay: number) => askServer("delay+confidence", { privateMode: false, sure, delay }, limits);
  assert.equal(ask([0.9, 0.5], 0.3), true);
  assert.equal(ask([0.9, 0.8], 0.3), false);
  assert.equal(ask([0.9, 0.5], 2), false);
  assert.equal(ask([], 0.3), false);
});

test("a failed server is left alone for a while, then tried again", () => {
  const delay = new Delay(0.4);
  delay.failed(100);
  assert.equal(delay.expected(105), Infinity);
  assert.equal(delay.expected(111), 0.4);
});
