import { Speech } from "../modules/speech";

/** Kept on the phone. The Words tab and the backup file come in weeks 15 to 16. */
export interface SavedWord { spoken: string; standard: string; meaning: string; language: string; added: string }

const KEY = "words";
export const savedWords = (): SavedWord[] => JSON.parse(Speech.read(KEY) ?? "[]") as SavedWord[];
export const hasWord = (spoken: string): boolean => savedWords().some((w) => w.spoken === spoken);
export function addWord(word: SavedWord): void {
  if (!hasWord(word.spoken)) Speech.write(KEY, JSON.stringify([...savedWords(), word]));
}
