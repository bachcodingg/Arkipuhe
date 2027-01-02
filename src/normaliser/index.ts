import { keep, possessed, secondPerson, wePassive, words } from "./lexicon.ts";

export interface WordPair {
  /** The word as said, without punctuation. */
  spoken: string;
  /** One or more standard words. Equal to `spoken` when nothing changed. */
  standard: string;
  changed: boolean;
  /** A guess that context could overturn. The caption gives it a dotted line. */
  unsure: boolean;
  /** Names of the rules that fired, in order. Later this selects the explanation. */
  rules: string[];
  before: string;
  after: string;
}

interface Result { standard: string; rules: string[]; unsure?: boolean }

const isBack = (word: string) => /[aou]/.test(word);
/** Picks the ending that fits Finnish vowel harmony. */
const harmony = (word: string, back: string, front: string) => (isBack(word) ? back : front);

/** tuuksä → tuletko sinä, haluutsä → haluatko sinä, maksaks sä → maksatko */
function youForm(stem: string): string {
  const known = secondPerson.get(stem);
  const verb = known ?? `${/^halu+$/.test(stem) ? "halua" : stem}t`;
  return verb + harmony(verb, "ko", "kö");
}

const adjectives = /^(korke|pime|nope|vaike|tärke|selke|oike|kauhe|hirve|ruske|make|kipe|sake|kosteke)e(n|t|t[aä]|ll[aä]|ss[aä]|mpi|ksi)?$/;

/** Ending and sound rules. They run in order and may stack: kaheksalt → kaheksalta → kahdeksalta. */
const soundRules: [name: string, apply: (word: string) => string][] = [
  ["lost-final-a", (w) => (/(l|s)t$/.test(w) ? w + harmony(w, "a", "ä") : w)],
  ["lost-final-la", (w) => (w.length > 3 && /[aeiouyäö]l$/.test(w) ? w + harmony(w, "la", "lä") : w)],
  ["lost-d-number", (w) => w.replace(/^kahe(?=[klnst])/, "kahde").replace(/^yhe(?=[klnst])/, "yhde")],
  ["short-tens", (w) => w.replace(/^(kaks|kol|neljä|viis|kuus|seittemän|kaheksan|kahdeksan|yheksän|yhdeksän)kyt$/, (_, n: string) =>
    ({ kaks: "kaksi", kol: "kolme", viis: "viisi", kuus: "kuusi", seittemän: "seitsemän", kaheksan: "kahdeksan", yheksän: "yhdeksän" }[n] ?? n) + "kymmentä")],
  ["lost-si", (w) => w.replace(/^(.{2,}[aeiouyäö])ks$/, "$1ksi")],
  ["conditional-i", (w) => (/^.{2,}ttais$|^.{2,}ttäis$/.test(w) ? `${w}iin` : /^.{2,}is$/.test(w) ? `${w}i` : w === "pitäs" ? "pitäisi" : w)],
  ["participle-t", (w) => (/(ll|nn|ss|[aeiouyäö]n)[uy]$/.test(w) && w.length > 4 ? `${w}t` : w)],
  ["ea-to-ee", (w) => w.replace(adjectives, (_, stem: string, end = "") => stem + harmony(stem, "a", "ä") + end)],
  ["nen-i", (w) => w.replace(/^(.{3,}[ao])nen$/, "$1inen")],
  ["want-vowel", (w) => w.replace(/^halui(?=s)/, "haluai")],
];

function soundChanges(word: string): Result {
  const rules: string[] = [];
  let standard = word;
  for (const [name, apply] of soundRules) {
    const next = apply(standard);
    if (next !== standard) rules.push(name);
    standard = next;
  }
  return { standard, rules };
}

const firstPerson = new Map(Object.entries({ voiks: "voinko", voinks: "voinko", saaks: "saanko", saanks: "saanko", tuunks: "tulenko", ooks: "olenko", oonks: "olenko" }));

function convert(word: string, previous: string[], next: string | undefined): Result {
  const last = previous.at(-1);

  // Questions: -ksä, -tsä, and -ks with or without a separate "sä".
  let m = /^(.{2,})[kt]sä$/.exec(word);
  if (m?.[1] && !keep.has(word)) return { standard: `${youForm(m[1])} sinä`, rules: ["question-ksä"] };
  // Question words stay question words before "sä": paljonks sä, kauanks sä.
  m = /^(paljon|kauan)ks$/.exec(word);
  if (m?.[1]) return { standard: `${m[1]}ko`, rules: ["question-ks"] };
  m = /^(.{2,}tte)ks$/.exec(word);
  if (m?.[1] && next === "te") {
    const verb = m[1] === "ootte" ? "olette" : m[1];
    return { standard: verb + harmony(verb, "ko", "kö"), rules: ["question-ks"] };
  }
  if (next === "mä" && firstPerson.has(word)) return { standard: firstPerson.get(word)!, rules: ["question-ks"] };
  m = /^(.*(?:[aeiouyäö]|n))ks$/.exec(word);
  // A question starts its clause. Later in the sentence, -ks is the ending -ksi: tuli kipeeks.
  if (m?.[1] && !words.has(word) && (previous.length === 0 || next === "sä" || /^(mi|ku|no|ja|mut|mutta|nii)/.test(last!))) {
    const stem = m[1];
    if (next === "me" && wePassive.has(stem)) {
      const verb = wePassive.get(stem)!;
      return { standard: verb.replace(/mme$/, "mmeko").replace(/^(.*[äöy].*)ko$/, (_, v: string) => v + harmony(v, "ko", "kö")), rules: ["question-ks", "we-passive"] };
    }
    if (next === "sä" || next === "sinä") return { standard: youForm(stem), rules: ["question-ks"] };
    const verb = stem === "mee" ? "menee" : stem === "tuu" ? "tulee" : stem;
    // A translative such as "ajaks" has a single vowel before -ks. Verbs have two, or "on".
    if (/([aeiouyäö]{2}|n|is)$/.test(stem)) return { standard: verb + harmony(verb, "ko", "kö"), rules: ["question-ks"] };
  }

  // Questions built from a shortened form: ootko, oisko, voisko, pitäiskö.
  m = /^(.{2,})(ko|kö)$/.exec(word);
  if (m?.[1]) {
    const inner = words.get(m[1])?.standard ?? soundChanges(m[1]).standard;
    if (inner !== m[1]) return { standard: inner + m[2], rules: ["question-short"] };
  }

  if (word === "emmä") return { standard: "en minä", rules: ["merged-no"] };
  if (word === "paljon" && previous.length === 0) return { standard: "paljonko", rules: ["question-dropped-ko"], unsure: true };
  if (word === "ku" && last === "ennen") return { standard: "kuin", rules: ["word"] };

  const possessor = last && /^(mun|sun|meiän|meidän|minun|sinun)$/.exec(last)?.[0];
  const stem = possessor && possessed.get(word);
  if (stem) {
    const suffix = /^(mun|minun)$/.test(possessor) ? "ni" : /^(sun|sinun)$/.test(possessor) ? "si" : "mme";
    return { standard: stem + suffix, rules: ["possessive"] };
  }
  const weForm = wePassive.get(word);
  if (weForm && previous.slice(-2).includes("me") && !previous.slice(-2).includes("ei")) return { standard: weForm, rules: ["we-passive"] };

  // "Et" is "you do not" after sinä, and "that" elsewhere. "Sano" gives an order at the start and tells the past after a subject.
  if ((word === "et" && /^(sä|sinä)$/.test(last ?? "")) || (word === "sano" && previous.length === 0)) return { standard: word, rules: [] };
  const entry = words.get(word);
  if (entry) return { standard: entry.standard, rules: entry.standard === word ? [] : ["word"], unsure: entry.unsure };
  if (keep.has(word)) return { standard: word, rules: [] };
  return soundChanges(word);
}

/** Turns one spoken sentence into word pairs for the caption. */
export function normalise(sentence: string): WordPair[] {
  const tokens = sentence.trim().split(/\s+/).filter(Boolean).map((token) => {
    const [, before = "", spoken = "", after = ""] = /^([^\p{L}\p{N}]*)(.*?)([^\p{L}\p{N}]*)$/u.exec(token)!;
    return { before, spoken, after };
  });
  const lower = tokens.map((t) => t.spoken.toLocaleLowerCase("fi"));
  // Context stops at punctuation, so "et, mä..." is not read as one phrase.
  let start = 0;
  return tokens.map((token, i) => {
    const word = lower[i]!;
    const capital = /^\p{Lu}/u.test(token.spoken);
    const isName = capital && i > 0 && !/[.!?]$/.test(tokens[i - 1]!.after);
    const result = isName || !word
      ? { standard: word, rules: [] }
      : convert(word, lower.slice(start, i), token.after ? undefined : lower[i + 1]);
    if (token.after) start = i + 1;
    const changed = result.standard !== word;
    let standard = changed ? result.standard : token.spoken;
    if (changed && capital) standard = standard[0]!.toLocaleUpperCase("fi") + standard.slice(1);
    return { ...token, standard, changed, unsure: result.unsure ?? false, rules: result.rules };
  });
}

/** The same result as one line of text. */
export const toStandard = (sentence: string): string =>
  normalise(sentence).map((p) => p.before + p.standard + p.after).join(" ");
