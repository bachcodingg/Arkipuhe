/** Turns the tables in content/ into content.ts for the app: npm run content */
import { readFileSync, writeFileSync } from "node:fs";
import { LANGUAGES } from "../help/explain.ts";
import type { CheckQuestion, Item, Situation, Texts } from "./types.ts";

type Row = Record<string, string>;
function read(name: string): Row[] {
  const [head, ...lines] = readFileSync(new URL(`../../content/${name}.tsv`, import.meta.url), "utf8").replace(/(\r?\n)+$/, "").split(/\r?\n/).map((l) => l.split("\t"));
  return lines.map((cells, i) => {
    if (cells.length !== head!.length) throw new Error(`${name}.tsv, line ${i + 2}: ${cells.length} columns instead of ${head!.length}`);
    return Object.fromEntries(head!.map((h, j) => [h, cells[j]!.trim()]));
  });
}
const texts = (row: Row, before = ""): Texts => Object.fromEntries(LANGUAGES.map((l) => [l, row[before + l]!])) as Texts;

export function build(): string {
  const items = read("items").map((r) => ({
    id: r.id, level: r.level, topic: r.topic, kind: r.kind, text: r.text, answer: r.answer,
    wrong: [r.wrong1, r.wrong2].filter(Boolean), standard: r.standard, meaning: texts(r), why: r.why,
  }) as Item);
  const sentences = Map.groupBy(read("prepare"), (r) => r.situation!);
  const situations: Situation[] = read("situations").map((r) => ({
    id: r.id!, title: texts(r), sentences: (sentences.get(r.id!) ?? []).map((s) => ({ spoken: s.spoken!, standard: s.standard!, meaning: texts(s) })),
  }));
  const check = read("check").map((r) => ({
    level: r.level, skill: r.skill, text: r.text, question: texts(r, "question_"), options: ["answer_", "wrong1_", "wrong2_"].map((o) => texts(r, o)),
  }) as CheckQuestion);
  const list = (name: string, type: string, rows: unknown[]) => `export const ${name}: ${type}[] = [\n${rows.map((r) => `  ${JSON.stringify(r)},`).join("\n")}\n];\n`;
  return `/* Generated from content/*.tsv by "npm run content". Do not edit. */\nimport type { CheckQuestion, Item, Situation } from "./types.ts";\n\n` +
    list("items", "Item", items) + list("situations", "Situation", situations) + list("check", "CheckQuestion", check);
}

if (import.meta.main) writeFileSync(new URL("content.ts", import.meta.url), build());
