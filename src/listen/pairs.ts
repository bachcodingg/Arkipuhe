import type { Frames, HeardWord } from "./ctc.ts";
import { decode, type Alphabet } from "../normaliser/learned.ts";
import { normalise, type WordPair } from "../normaliser/index.ts";

/**
 * `heard`: below this the recogniser's word gets a dotted line.
 * `standard`: below this the trained model's change is not used. Its wrong changes to everyday
 * words are nearly all below 0.7 (chosen on dev data, see research/normaliser/README.md).
 */
export const SURE = { heard: 0.8, standard: 0.7 };

/**
 * Joins three views of a sentence: what was heard, what the rules say and what the trained
 * model says. The rules win where they know the word, because they can also explain it.
 */
export function toPairs(heard: HeardWord[], frames?: Frames, alphabet?: Alphabet): WordPair[] {
  const words = heard.map((w) => w.text);
  const guesses = frames && alphabet ? decode(words, frames, alphabet) : undefined;
  return normalise(words.join(" ")).map((pair, i) => {
    const guess = guesses?.[i], unheard = heard[i]!.sure < SURE.heard;
    // A rule that depends on context is only a fallback for the model.
    if (!guess || (pair.changed && !pair.unsure)) return { ...pair, unsure: pair.unsure || unheard };
    if (guess.sure < SURE.standard) return { ...pair, unsure: pair.unsure || unheard || guess.standard !== pair.standard };
    const changed = guess.standard !== pair.spoken;
    return { ...pair, standard: guess.standard, changed, unsure: unheard, rules: !changed ? [] : guess.standard === pair.standard ? pair.rules : ["learned"] };
  });
}
