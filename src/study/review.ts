import type { Language } from "../help/explain.ts";
import { addDays } from "./day.ts";
import { why } from "./grammar.ts";
import type { Item, Level, SavedWord } from "./types.ts";

export interface Progress {
  /** Box and next day, by card. A right answer moves the card one box up, a wrong one to the start. */
  cards: Record<string, { box: number; due: string }>;
  days: { date: string; level: Level; answered: number; right: number; finished: boolean }[];
}
export const newProgress = (): Progress => ({ cards: {}, days: [] });
const WAIT = [1, 2, 4, 8, 16, 32];

/** How many of each kind one day holds. */
export const DAILY: Record<Level, Partial<Record<Item["kind"], number>>> = {
  A1: { word: 5 }, A2: { gap: 8 }, B1: { gap: 10, speak: 1 }, B2: { gap: 3, summary: 2, speak: 1 },
};

export interface Card {
  id: string; kind: Item["kind"]; text: string;
  /** What the phone says. Empty when there is nothing to hear. */
  say: string;
  options: string[]; right: number;
  meaning: string; standard: string; why: string;
  /** The user's own word. */
  own: boolean;
}

/** Seeded, so a day's cards stay the same when the app is opened again. */
function dice(seed: string): () => number {
  let state = 2166136261;
  for (const c of seed) state = Math.imul(state ^ c.codePointAt(0)!, 16777619);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffle<T>(list: T[], seed: string): T[] {
  const roll = dice(seed), out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(roll() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

function mix(answer: string, wrong: string[], seed: string): { options: string[]; right: number } {
  const options = shuffle([answer, ...wrong], seed);
  return { options, right: options.indexOf(answer) };
}

function fromItem(item: Item, all: Item[], language: Language, today: string): Card {
  const base = { id: item.id, kind: item.kind, text: item.text, meaning: item.meaning[language], standard: item.standard, why: why(item.why, language), own: false };
  if (item.kind === "speak") return { ...base, say: "", options: [], right: -1, standard: item.answer };
  if (item.kind === "word") {
    const others = all.filter((o) => o.kind === "word" && o.topic === item.topic && o.id !== item.id).map((o) => o.meaning[language]);
    return { ...base, say: item.text, ...mix(item.meaning[language], shuffle(others, item.id + today).slice(0, 2), today + item.id) };
  }
  return { ...base, say: item.text.replace("___", item.answer), ...mix(item.answer, item.wrong, today + item.id) };
}

export const wordId = (word: SavedWord): string => `own:${word.spoken}`;
const letters = (word: string) => word.toLocaleLowerCase("fi");

/** Asks for the user's word in the sentence it came from. */
function fromWord(word: SavedWord, words: SavedWord[], all: Item[], today: string): Card | undefined {
  const sentence = word.sentence ?? word.spoken, at = sentence.split(" ").findIndex((w) => letters(w) === letters(word.spoken));
  const text = word.sentence && at >= 0 && sentence.includes(" ") ? sentence.split(" ").map((w, i) => (i === at ? "___" : w)).join(" ") : "___";
  const pool = [...words.map((w) => w.spoken), ...all.filter((i) => i.kind === "gap" && !i.answer.includes(" ")).map((i) => i.answer)];
  const others = [...new Set(pool.map(letters))].filter((w) => w !== letters(word.spoken) && w !== letters(word.standard));
  // Words of about the same length are harder to tell apart, so they make the better question.
  const near = shuffle(others, today + word.spoken).sort((a, b) => Math.abs(a.length - word.spoken.length) - Math.abs(b.length - word.spoken.length));
  return { id: wordId(word), kind: "gap", text, say: sentence, ...mix(word.spoken, near.slice(0, 2), today + word.spoken), meaning: word.meaning, standard: word.standard, why: "", own: true };
}

/** The day's cards: the user's own words first, up to half, then practice items. */
export function session(progress: Progress, words: SavedWord[], all: Item[], level: Level, language: Language, today: string): Card[] {
  const due = (id: string) => progress.cards[id]?.due ?? "";
  const mine = all.filter((i) => i.level === level), plan = DAILY[level];
  const size = Object.values(plan).reduce((a, b) => a + b, 0);
  const own = words.filter((w) => due(wordId(w)) <= today).sort((a, b) => due(wordId(a)).localeCompare(due(wordId(b)))).slice(0, Math.floor(size / 2));
  const cards = own.map((w) => fromWord(w, words, all, today)).filter((c) => c !== undefined);
  let room = size - cards.length;
  for (const kind of ["speak", "summary", "word", "gap"] as const) {
    const count = Math.min(plan[kind] ?? 0, room), ready = shuffle(mine.filter((i) => i.kind === kind), level);
    const fresh = ready.filter((i) => !due(i.id)), seen = ready.filter((i) => due(i.id)).sort((a, b) => due(a.id).localeCompare(due(b.id)));
    const old = seen.filter((i) => due(i.id) <= today);
    // A third is always new, or repeats would crowd out the rest of the content.
    const few = fresh.slice(0, Math.ceil(count / 3));
    const take = [...new Set([...few, ...old.slice(0, count - few.length), ...fresh, ...seen])].slice(0, count);
    room -= take.length;
    cards.push(...take.map((i) => fromItem(i, mine, language, today)));
  }
  // Speaking takes longest, so it comes last. After a break, only the rest of the day's cards are left.
  const began = progress.days.find((d) => d.date === today && d.level === level && !d.finished)?.answered ?? 0;
  return cards.sort((a, b) => Number(a.kind === "speak") - Number(b.kind === "speak")).slice(Math.min(began, cards.length - 1));
}

/** Speaking has no right or wrong, so it moves the card on but does not count in the score. */
export function answer(progress: Progress, card: Pick<Card, "id" | "kind">, right: boolean, level: Level, today: string): Progress {
  const box = right ? Math.min((progress.cards[card.id]?.box ?? 0) + 1, WAIT.length - 1) : 0;
  const cards = { ...progress.cards, [card.id]: { box, due: addDays(today, WAIT[box]!) } };
  if (card.kind === "speak") return { ...progress, cards };
  const now = progress.days.find((d) => d.date === today && d.level === level) ?? { date: today, level, answered: 0, right: 0, finished: false };
  return { cards, days: [...progress.days.filter((d) => d !== now), { ...now, answered: now.answered + 1, right: now.right + Number(right) }] };
}

export function finish(progress: Progress, level: Level, today: string): Progress {
  return { ...progress, days: progress.days.map((d) => (d.date === today && d.level === level ? { ...d, finished: true } : d)) };
}

/** Days with a finished review. The pass mark for weeks 15 to 16 counts these. */
export const reviewDays = (progress: Progress): number => new Set(progress.days.filter((d) => d.finished).map((d) => d.date)).size;
