import assert from "node:assert/strict";
import { test } from "node:test";
import { parseCsv } from "../src/gates/csv.ts";
import { cafeGate, interviewGate, prototypeGate, sketchGate } from "../src/gates/gates.ts";

const levels = ["A1", "A2", "B1", "B2"];
const people = (n: number, yes: number, column: string) =>
  Array.from({ length: n }, (_, i) => ({ participant: `P${i}`, level: levels[i % 4]!, [column]: i < yes ? "yes" : "no" }));

test("interviews pass at 6 of 10, fail at 5", () => {
  assert.equal(interviewGate(people(10, 6, "unprompted_problem")).status, "pass");
  assert.equal(interviewGate(people(10, 5, "unprompted_problem")).status, "fail");
  assert.equal(interviewGate(people(20, 6, "unprompted_problem")).status, "fail");
});

test("too few people or a missing level is not a pass", () => {
  assert.equal(interviewGate([]).status, "not enough people yet");
  assert.equal(interviewGate(people(9, 9, "unprompted_problem")).status, "not enough people yet");
  const oneLevel = people(10, 10, "unprompted_problem").map((p) => ({ ...p, level: "A2" }));
  assert.equal(interviewGate(oneLevel).status, "not enough people yet");
});

test("sketches pass at 4 of 5", () => {
  assert.equal(sketchGate(people(5, 4, "found_listen")).status, "pass");
  assert.equal(sketchGate(people(5, 3, "found_listen")).status, "fail");
});

test("bad answers and repeated people are refused", () => {
  assert.throws(() => sketchGate([{ participant: "P1", found_listen: "maybe" }]), /yes or no/);
  const p = { participant: "P1", found_listen: "yes" };
  assert.throws(() => sketchGate([p, p]), /repeated/);
});

test("csv handles quotes, commas and an empty table", () => {
  assert.deepEqual(parseCsv('a,b\r\n1,"x, ""y"""\r\n'), [{ a: "1", b: 'x, "y"' }]);
  assert.deepEqual(parseCsv("a,b\n"), []);
  assert.throws(() => parseCsv("a,b\n1"), /expected 2/);
});

test("the prototype needs all six tasks from 4 of 5 people", () => {
  const all = { understand_now: "yes", save_word: "yes", prepare: "yes", ask_back: "yes", review: "yes", first_use: "yes" };
  const rows = [1, 2, 3, 4, 5].map((n) => ({ participant: `P${n}`, ...all }));
  rows[0]!.review = "no";
  assert.equal(prototypeGate(rows).status, "pass");
  rows[1]!.prepare = "no";
  assert.equal(prototypeGate(rows).status, "fail");
  assert.deepEqual(prototypeGate(rows).notes, ["1 did not finish prepare", "1 did not finish review"]);
});

test("the café test needs 8 of 10 sentences from 4 of 5 people", () => {
  const people = (scores: string[]) => scores.map((sentences_right, i) => ({ participant: `P${i}`, sentences_right }));
  assert.equal(cafeGate(people(["8", "9", "10", "8", "2"])).status, "pass");
  assert.equal(cafeGate(people(["8", "9", "10", "7", "2"])).status, "fail");
  assert.throws(() => cafeGate(people([""])), /0 to 10/);
});
