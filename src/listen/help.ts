import type { WordPair } from "../normaliser/index.ts";
import type { Level } from "../study/types.ts";

/** What each level sees. The layout stays the same; a higher level only takes help away. */
export const HELP: Record<Level, { translationFirst: boolean; standard: boolean; translation: boolean; replaySpeed: number; wordByWord: boolean; rules: boolean }> = {
  A1: { translationFirst: true, standard: false, translation: true, replaySpeed: 0.6, wordByWord: true, rules: false },
  A2: { translationFirst: false, standard: true, translation: true, replaySpeed: 0.7, wordByWord: false, rules: true },
  B1: { translationFirst: false, standard: true, translation: false, replaySpeed: 1, wordByWord: false, rules: true },
  B2: { translationFirst: false, standard: false, translation: false, replaySpeed: 1, wordByWord: false, rules: true },
};

const SMALL = new Set(("minä sinä hän se me te he ne minun sinun minulla sinulla minulle sinulle tämä tuo nämä nuo tässä siinä tuossa täällä siellä " +
  "tuolla että ja mutta tai vai niin kun jos kuin koska joo ei en et emme ette eivät on olen olet olemme olette ovat oli ollut ole onko oletko " +
  "no nyt vain jo sitten kyllä vähän mitä mikä missä mihin kuka voi pitää siis sitä tätä sen tämän").split(" "));

/** One or two words worth learning, for A1. Returns their places in the sentence. */
export function keyWords(pairs: WordPair[]): number[] {
  return pairs.map((p, i) => ({ i, p }))
    .filter(({ p }) => !p.unsure && p.standard.length > 3 && !SMALL.has(p.standard.toLocaleLowerCase("fi").split(" ")[0]!))
    .sort((a, b) => b.p.standard.length - a.p.standard.length).slice(0, 2).map(({ i }) => i).sort((a, b) => a - b);
}

/** Commas make the phone's voice stop between words. */
export const replayText = (pairs: WordPair[], wordByWord: boolean): string => pairs.map((p) => p.spoken).join(wordByWord ? ", " : " ");
