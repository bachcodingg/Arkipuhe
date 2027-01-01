import assert from "node:assert/strict";
import { test } from "node:test";
import { Captioner, RATE, type Job } from "../src/listen/captioner.ts";
import { LETTERS, toWords } from "../src/listen/ctc.ts";

const frames = (text: string, chance = 1) => {
  const best = [...text].map((c) => (c === "_" ? 0 : LETTERS.indexOf(c as never)));
  return { best, chance: best.map(() => chance) };
};

test("ctc joins repeats, keeps double letters split by a blank, and splits words", () => {
  assert.deepEqual(toWords(frames("__mmää||ttuu_un_|")).map((w) => w.text), ["mä", "tuun"]);
  assert.deepEqual(toWords(frames("___")), []);
  assert.equal(toWords(frames("oon", 0.5))[0]!.sure, 0.5);
});

/** Loud noise for speech, faint noise for silence, pushed in 100 ms pieces. */
function play(parts: [seconds: number, loud: boolean][], run = (c: Captioner): Job[] => { const j = c.next(); return j ? [j] : []; }) {
  const captioner = new Captioner(), jobs: (Job & { at: number })[] = [];
  let at = 0, seed = 1;
  for (const [length, loud] of parts) for (let t = 0; t < length * 10; t++) {
    captioner.push(Float32Array.from({ length: RATE / 10 }, () => {
      seed = (seed * 16807) % 2147483647;
      return (seed / 2147483647 - 0.5) * (loud ? 0.4 : 0.002);
    }));
    at += 0.1;
    for (const job of run(captioner)) jobs.push({ ...job, at });
  }
  return { jobs, captioner };
}

test("silence is never recognised", () => assert.equal(play([[20, false]]).jobs.length, 0));

test("the first job comes within a second of speech, and a pause ends the sentence", () => {
  const { jobs } = play([[2, false], [3, true], [2, false]]);
  assert.ok(jobs[0]!.at - 2 <= 1, `first job after ${jobs[0]!.at - 2} s`);
  assert.equal(jobs.filter((j) => j.last).length, 1);
  assert.ok(Math.abs(jobs.at(-1)!.sound.length / RATE - 3.5) < 0.35);
});

test("two sentences get two ids", () => {
  const { jobs } = play([[1, false], [2, true], [1, false], [2, true], [1, false]]);
  assert.deepEqual(jobs.filter((j) => j.last).map((j) => j.id), [0, 1]);
});

test("speech without a pause is cut, and no sound is lost or doubled", () => {
  const { jobs, captioner } = play([[1, false], [30, true]]);
  const rest = captioner.stop();
  const total = [...jobs.filter((j) => j.last), rest!].reduce((sum, j) => sum + j.sound.length, 0) / RATE;
  assert.ok(jobs.filter((j) => j.last).every((j) => j.sound.length <= 12.2 * RATE));
  assert.ok(Math.abs(total - 30.3) < 0.2, `${total} s`);
});

test("a slow phone recognises less often", () => {
  const count = (took: number) => play([[1, false], [10, true]], (c) => {
    const job = c.next();
    if (job) c.finish(job, { best: [], chance: [] }, took);
    return job ? [job] : [];
  }).jobs.length;
  assert.ok(count(4) < count(0.1) / 3);
});

test("stop without speech gives nothing", () => assert.equal(new Captioner().stop(), undefined));

test("every job is long enough for the recogniser, whatever is left after a cut", () => {
  // Speech that stops just after, just before and long after a 12 second cut.
  for (const length of [11.2, 11.6, 12, 12.1, 12.3, 12.7, 23.9, 24.2]) {
    const { jobs, captioner } = play([[1, false], [length, true], [2, false]]);
    for (const job of jobs) assert.ok(job.sound.length >= RATE / 2, `${length} s of speech gave a job of ${job.sound.length} samples`);
    assert.equal(captioner.isSpeaking, false);
  }
  const { captioner } = play([[1, false], [0.2, true]]);
  const rest = captioner.stop();
  assert.ok(!rest || rest.sound.length >= RATE / 2);
});
