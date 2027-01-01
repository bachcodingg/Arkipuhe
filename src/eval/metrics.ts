/** Lower-case words without punctuation, so scores ignore commas and capitals. */
export const toWords = (text: string): string[] =>
  text.toLocaleLowerCase("fi").match(/[\p{L}\p{N}]+/gu) ?? [];

/** Fewest word insertions, deletions and substitutions between two texts. */
export function wordErrors(reference: string, output: string): { errors: number; words: number } {
  const ref = toWords(reference);
  const out = toWords(output);
  let row = Array.from({ length: out.length + 1 }, (_, j) => j);
  ref.forEach((word, i) => {
    const next = [i + 1];
    out.forEach((other, j) => next.push(Math.min(row[j + 1]! + 1, next[j]! + 1, row[j]! + (word === other ? 0 : 1))));
    row = next;
  });
  return { errors: row[out.length]!, words: ref.length };
}

export interface Pair { reference: string; output: string }

export function score(pairs: Pair[]): { wer: number; exact: number } {
  let errors = 0, words = 0, exact = 0;
  for (const { reference, output } of pairs) {
    const r = wordErrors(reference, output);
    errors += r.errors;
    words += r.words;
    if (r.errors === 0) exact++;
  }
  return { wer: errors / words, exact: exact / pairs.length };
}

/** Small seeded generator, so a report is the same on every run. */
function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** 95% bootstrap interval over sentences for any statistic of `items`. */
export function interval<T>(items: T[], statistic: (sample: T[]) => number, rounds = 2000): [low: number, high: number] {
  const next = random(1);
  const values = Array.from({ length: rounds }, () =>
    statistic(items.map(() => items[Math.floor(next() * items.length)]!))).sort((a, b) => a - b);
  return [values[Math.floor(rounds * 0.025)]!, values[Math.ceil(rounds * 0.975) - 1]!];
}
