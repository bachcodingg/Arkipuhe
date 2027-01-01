import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { colour, contrast, pairs, toCss } from "../src/design/tokens.ts";

for (const { front, back, minimum, use } of pairs) {
  test(`${use}: ${front} on ${back} reaches ${minimum} to 1`, () => {
    const ratio = contrast(colour[front], colour[back]);
    assert.ok(ratio >= minimum, `only ${ratio.toFixed(2)}`);
  });
}

test("matches the contrast figures promised in the plan", () => {
  const ratio = (a: keyof typeof colour, b: keyof typeof colour) => contrast(colour[a], colour[b]).toFixed(1);
  assert.deepEqual(
    [ratio("white", "lake"), ratio("ink", "cloudberry"), ratio("ink", "white"), ratio("quiet", "white")],
    ["8.5", "10.8", "17.1", "6.9"]);
});

test("design/tokens.css is up to date", () => {
  const css = readFileSync(new URL("../design/tokens.css", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  assert.equal(css, toCss(), "run npm run tokens");
});
