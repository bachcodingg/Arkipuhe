import type { Frames, HeardWord } from "./ctc.ts";
import { decode, type Alphabet } from "../normaliser/learned.ts";
import { normalise, type WordPair } from "../normaliser/index.ts";

/** Below this the word gets a dotted line. Chosen in research/recognisers/README.md. */
export const SURE = { heard: 0.8, standard: 0.6 };

/**
 * Joins three views of a sentence: what was heard, what the rules say and what the trained
 * model says. The rules win where they know the word, because they can also explain it.
 */
export function toPairs(heard: HeardWord[], frames?: Frames, alphabet?: Alphabet): WordPair[] {
  const words = heard.map((w) => w.text);
  const byRule = normalise(words.join(" "));
  const guesses = frames && alphabet ? decode(words, frames, alphabet) : undefined;
  return byRule.map((pair, i) => {
    const guess = guesses?.[i];
    const useRule = !guess || (pair.changed && !pair.unsure);
    const standard = useRule ? pair.standard : guess.standard;
    const changed = standard !== pair.spoken;
    return {
      ...pair, standard, changed,
      rules: !changed ? [] : standard === pair.standard ? pair.rules : ["learned"],
      unsure: heard[i]!.sure < SURE.heard || (useRule ? !guess && pair.unsure : guess.sure < SURE.standard),
    };
  });
}
