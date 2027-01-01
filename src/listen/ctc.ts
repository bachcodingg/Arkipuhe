/** One step of a recogniser: the best letter and how likely it was. Native code sends only these. */
export interface Frames { best: ArrayLike<number>; chance: ArrayLike<number> }
export interface HeardWord { text: string; /** 0 to 1 */ sure: number }

/** Letters of Aalto's colloquial Finnish models, in the order of their vocab.json. */
export const LETTERS = ["<pad>", "<s>", "</s>", "<unk>", "|", "v", "u", "o", "h", "i", "n", "j", "ä", "y", "t", "p", "a",
  "s", "m", "e", "l", "k", "r", "d", "ö", "g", "f", "b", "c", "z", "w", "q", "x", "å"] as const;

/** Best path: join repeats, drop blanks, split at "|". A word is as sure as the average of its letters. */
export function toWords({ best, chance }: Frames): HeardWord[] {
  const words: HeardWord[] = [];
  let text = "", total = 0, last = -1;
  const close = () => {
    if (text) words.push({ text, sure: total / text.length });
    text = "";
    total = 0;
  };
  for (let i = 0; i < best.length; i++) {
    const letter = LETTERS[best[i]!] ?? "";
    if (best[i] !== last) {
      if (letter === "|") close();
      else if (letter.length === 1) {
        text += letter;
        total += chance[i]!;
      }
    }
    last = best[i]!;
  }
  close();
  return words;
}
