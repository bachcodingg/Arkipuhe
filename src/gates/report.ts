import { readFileSync } from "node:fs";
import { parseCsv } from "./csv.ts";
import { numbered } from "../study/sheet.ts";
import { cafeGate, interviewGate, itemGate, prototypeGate, reviewGate, sketchGate, type Gate } from "./gates.ts";

const read = (path: string) => parseCsv(readFileSync(new URL(`../../research/${path}`, import.meta.url), "utf8"));
const print = (g: Gate, what = "people") => {
  console.log(`${g.name}: ${g.status}. ${g.yes} yes, ${g.people} of ${g.needed} ${what}. Pass mark ${g.passMark} of ${g.needed}.`);
  for (const note of g.notes) console.log(`  ${note}`);
};
print(interviewGate(read("interviews/results.csv")));
print(sketchGate(read("sketch-test/results.csv")));
print(prototypeGate(read("prototype-test/results.csv")));
print(cafeGate(read("cafe-test/results.csv")));
print(reviewGate(read("review-test/results.csv")));
print(itemGate(read("items/review.csv"), new Map(numbered().map(({ number, item }) => [String(number), item.level]))), "items");
