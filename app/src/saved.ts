import type { SavedWord } from "../../src/study/types.ts";
import { get, set } from "./store";

export const hasWord = (spoken: string): boolean => get("words").some((w) => w.spoken === spoken);
export function addWord(word: SavedWord): void {
  if (!hasWord(word.spoken)) set("words", [...get("words"), word]);
}
export const removeWord = (spoken: string): void => set("words", get("words").filter((w) => w.spoken !== spoken));
