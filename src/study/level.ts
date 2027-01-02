import { addDays } from "./day.ts";
import type { Progress } from "./review.ts";
import { LEVELS, type Level } from "./types.ts";

/** Listening decides the captions, reading decides the practice. Many people read better than they listen. */
export interface Levels { listening: Level; reading: Level }

/** Captions at B1 and B2 hide the translation. `opened` counts how often it was asked for. */
export interface Peeks { level: Level; shown: number; opened: number }

const at = (level: Level) => LEVELS.indexOf(level);
// Chance of a right answer at or below one's level, and above it, where "I don't know" is also an answer.
const KNOWN = 0.85, ABOVE = 0.25;

/** The level that explains the answers best. An estimate from ten questions, not a certificate. */
export function estimate(answers: { level: Level; right: boolean }[]): Level {
  let best: Level = "A1", most = -Infinity;
  for (const level of LEVELS) {
    const fit = answers.reduce((sum, a) => {
      const chance = at(a.level) <= at(level) ? KNOWN : ABOVE;
      return sum + Math.log(a.right ? chance : 1 - chance);
    }, 0);
    // A tie goes to the lower level: too much help is better than too little.
    if (fit > most + 1e-9) [best, most] = [level, fit];
  }
  return best;
}

/** Up after 80% right on three different days. Down when more than half of the translations were opened. */
export function suggest(levels: Levels, progress: Progress, peeks: Peeks, today: string, quietUntil = ""): { skill: keyof Levels; to: Level } | undefined {
  if (today < quietUntil) return undefined;
  const latest = progress.days.filter((d) => d.finished && d.level === levels.reading).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3);
  const up = LEVELS[at(levels.reading) + 1];
  if (up && latest.length === 3 && latest.every((d) => d.right / d.answered >= 0.8)) return { skill: "reading", to: up };
  const down = LEVELS[at(levels.listening) - 1];
  if (down && peeks.level === levels.listening && peeks.shown >= 20 && peeks.opened / peeks.shown > 0.5) return { skill: "listening", to: down };
  return undefined;
}
/** After "not now", a suggestion rests for a week. */
export const quietFor = (today: string): string => addDays(today, 7);
