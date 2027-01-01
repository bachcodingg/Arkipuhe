/** For ml/report_normaliser.py: reads {words, best, chance} lines, answers with the rules' and the app's standard words. */
import { readFileSync } from "node:fs";
import { toPairs } from "../listen/pairs.ts";
import type { Alphabet } from "./learned.ts";

const alphabet = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Alphabet;
const answers = readFileSync(0, "utf8").trim().split("\n").map((line) => {
  const { words, best, chance } = JSON.parse(line) as { words: string[]; best: number[]; chance: number[] };
  const heard = words.map((text) => ({ text, sure: 1 }));
  return JSON.stringify({ rules: toPairs(heard).map((p) => p.standard), both: toPairs(heard, { best, chance }, alphabet).map((p) => p.standard) });
});
console.log(answers.join("\n"));
