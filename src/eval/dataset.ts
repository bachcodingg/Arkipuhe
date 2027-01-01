import { readFileSync } from "node:fs";

export const LEVELS = ["A1", "A2", "B1", "B2"] as const;
export const COLUMNS = ["id", "level", "situation", "split", "spoken", "standard", "english", "source", "checked_by"] as const;
export type Sentence = Record<(typeof COLUMNS)[number], string>;

export const DATASET = new URL("../../research/sentences/sentences.tsv", import.meta.url);

export function loadSentences(file: URL = DATASET): Sentence[] {
  const [header, ...lines] = readFileSync(file, "utf8").replace(/\r?\n$/, "").split(/\r?\n/);
  if (header !== COLUMNS.join("\t")) throw new Error(`Unexpected columns in ${file.pathname}`);
  return lines.map((line, i) => {
    const cells = line.split("\t");
    if (cells.length !== COLUMNS.length) throw new Error(`Line ${i + 2}: ${cells.length} columns, expected ${COLUMNS.length}`);
    return Object.fromEntries(COLUMNS.map((name, c) => [name, cells[c]])) as Sentence;
  });
}
