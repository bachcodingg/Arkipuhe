import type { Frames } from "../listen/ctc.ts";

/** ml/normaliser/normaliser.json: the order of letters and labels inside the model. */
export interface Alphabet { chars: string[]; labels: string[] }
export interface Guess { standard: string; /** 0 to 1, the least sure letter */ sure: number }

/** One number per letter, with one for each space between words. */
export function encode(words: string[], { chars }: Alphabet): number[] {
  const ids = new Map(chars.map((c, i) => [c, i]));
  return [...words.join(" ")].map((c) => ids.get(c) ?? 1);
}

/** Each letter's label says what it becomes. "=" keeps it. Every spoken word keeps its own result. */
export function decode(words: string[], { best, chance }: Frames, { labels }: Alphabet): Guess[] {
  let at = 0;
  return words.map((word) => {
    let standard = "", sure = 1;
    for (const letter of word) {
      const label = labels[best[at]!] ?? "=";
      standard += label === "=" || label === "<unk>" ? letter : label;
      sure = Math.min(sure, chance[at]!);
      at++;
    }
    at++; // the space
    return { standard: standard.trim() || word, sure };
  });
}
