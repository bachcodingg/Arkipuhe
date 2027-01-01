import assert from "node:assert/strict";
import { test } from "node:test";
import { chooseLimit, NETWORKS, replay, total, type Segment } from "../src/kaista/replay.ts";

const easy: Segment = { place: "A", seconds: 5, words: 10, sure: [0.95, 0.9], phoneErrors: 0, serverErrors: 0 };
const hard: Segment = { place: "A", seconds: 5, words: 10, sure: [0.95, 0.5], phoneErrors: 4, serverErrors: 1 };
const speech = [easy, hard, easy, hard];
const good = NETWORKS[0]!;

test("phone sends nothing, server sends everything, the switch sends the unsure half", () => {
  assert.deepEqual([replay(speech, "phone", good, 0.7, 0.05)].map((o) => [o.errors, o.sent]), [[8, 0]]);
  assert.deepEqual([replay(speech, "server", good, 0.7, 0.05)].map((o) => [o.errors, o.sent]), [[2, 20]]);
  assert.deepEqual([replay(speech, "delay+confidence", good, 0.7, 0.05)].map((o) => [o.errors, o.sent]), [[2, 10]]);
});

test("without a connection the phone's words stay, and the switch soon stops sending", () => {
  const dead = { name: "dead", roundTrip: 0.1, upload: 1e6, lost: 1 };
  const many = Array.from({ length: 40 }, () => hard);
  const always = replay(many, "server", dead, 0.7, 0.05), smart = replay(many, "delay+confidence", dead, 0.7, 0.05);
  assert.equal(smart.errors, 160);
  assert.ok(smart.sent < always.sent * 0.6, `${smart.sent} of ${always.sent}`);
});

test("a slow server never delays the caption", () => assert.equal(replay(speech, "server", good, 0.7, 1).errors, 8));

test("the limit is the lowest that keeps the accuracy", () => {
  const limit = chooseLimit([speech], 0.05);
  assert.ok(limit > 0.5 && limit <= 0.54);
  assert.equal(total([]).words, 0);
});
