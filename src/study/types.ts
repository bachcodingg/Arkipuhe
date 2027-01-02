import type { Language } from "../help/explain.ts";

export const LEVELS = ["A1", "A2", "B1", "B2"] as const;
export type Level = (typeof LEVELS)[number];
export type Texts = Record<Language, string>;

/**
 * `word`: hear it and choose its meaning. `gap`: fill the ___. `summary`: hear a short text and
 * choose what it says. `speak`: say something yourself, `answer` is an example.
 */
export interface Item {
  id: string; level: Level; topic: string; kind: "word" | "gap" | "summary" | "speak";
  text: string; answer: string; wrong: string[]; standard: string; meaning: Texts; why: string;
}
export interface Sentence { spoken: string; standard: string; meaning: Texts }
export interface Situation { id: string; title: Texts; sentences: Sentence[] }
/** The first option is the right one. */
export interface CheckQuestion { level: Level; skill: "listening" | "reading"; text: string; question: Texts; options: Texts[] }

/** A word from the user's own day, with the sentence it was heard in. */
export interface SavedWord { spoken: string; standard: string; meaning: string; language: string; added: string; sentence?: string }
