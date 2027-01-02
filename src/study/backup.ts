import { LANGUAGES } from "../help/explain.ts";
import { LEVELS, type SavedWord } from "./types.ts";
import type { Levels } from "./level.ts";
import type { Progress } from "./review.ts";

/** Everything worth keeping. It holds sentences people said, so the file stays where the user puts it. */
export interface Backup { app: "arkipuhe"; version: 1; made: string; words: SavedWord[]; progress: Progress; levels: Levels }

const isText = (x: unknown): x is string => typeof x === "string";
const isDay = (x: unknown) => isText(x) && /^\d{4}-\d\d-\d\d$/.test(x);
const isCount = (x: unknown) => Number.isInteger(x) && (x as number) >= 0;
const isLevel = (x: unknown) => (LEVELS as readonly unknown[]).includes(x);

/** Reads a backup file, or nothing when the file is something else or damaged. */
export function readBackup(text: string): Backup | undefined {
  try {
    const b = JSON.parse(text) as Backup;
    const good = b.app === "arkipuhe" && b.version === 1 && isLevel(b.levels.listening) && isLevel(b.levels.reading)
      && b.words.every((w) => isText(w.spoken) && isText(w.standard) && isText(w.meaning) && (LANGUAGES as readonly string[]).includes(w.language) && isDay(w.added) && (w.sentence === undefined || isText(w.sentence)))
      && Object.values(b.progress.cards).every((c) => isCount(c.box) && c.box < 6 && isDay(c.due))
      && b.progress.days.every((d) => isDay(d.date) && isLevel(d.level) && isCount(d.answered) && isCount(d.right) && typeof d.finished === "boolean");
    return good ? b : undefined;
  } catch {
    return undefined;
  }
}
