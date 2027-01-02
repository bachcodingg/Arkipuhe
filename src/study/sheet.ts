/** Writes research/items/review.csv, the blind sheet for the Finnish speaker: npm run sheet */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { items } from "./content.ts";
import type { Item } from "./types.ts";

export const COLUMNS = ["number", "task", "right_answer", "wrong_answers", "english", "level", "natural", "comment"];

/** Neighbours in the table share a level, so the order is mixed and the number says nothing. */
export const numbered = (list: Item[] = items): { number: number; item: Item }[] =>
  list.map((item, i) => ({ item, key: ((i + 1) * 7919) % 10007 })).sort((a, b) => a.key - b.key).map(({ item }, i) => ({ number: i + 1, item }));

export function sheet(): string {
  const cell = (text: string) => (/[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text);
  const rows = numbered().map(({ number, item }) =>
    [String(number), item.text, item.answer || item.standard, item.wrong.join(" / "), item.meaning.en, "", "", ""].map(cell).join(","));
  return `${[COLUMNS.join(","), ...rows].join("\n")}\n`;
}

if (import.meta.main) {
  const file = new URL("../../research/items/review.csv", import.meta.url);
  // Never write over somebody's answers.
  const filled = existsSync(file) && readFileSync(file, "utf8").trim().split("\n").slice(1).some((line) => !line.trim().endsWith(",,,"));
  if (filled) throw new Error("review.csv already has answers. Move it away first.");
  writeFileSync(file, sheet());
}
