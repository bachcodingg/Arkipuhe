/** Replays saved recogniser results over three networks and four rules. No audio is needed. Writes research/kaista/report.md. */
import { readFileSync, writeFileSync } from "node:fs";
import { interval } from "../eval/metrics.ts";
import { askServer, Delay, type Rule } from "./switch.ts";

export interface Segment { place: string; seconds: number; words: number; sure: number[]; phoneErrors: number; serverErrors: number }
export interface Network { name: string; /** seconds */ roundTrip: number; /** sound uploaded per second, in bytes */ upload: number; lost: number; /** seconds up, then down */ outage?: [number, number] }
export interface Outcome { errors: number; words: number; sent: number; seconds: number; waits: number[] }

const BYTES = 32_000; // one second of 16-bit sound at 16 kHz
/** A better caption is no use after this many seconds. */
export const LATEST = 2;

export const NETWORKS: Network[] = [
  { name: "Good", roundTrip: 0.06, upload: 1_250_000, lost: 0 },
  { name: "Weak", roundTrip: 0.35, upload: 125_000, lost: 0.05 },
  { name: "Broken", roundTrip: 0.35, upload: 125_000, lost: 0.05, outage: [20, 20] },
];
export const RULES: Rule[] = ["phone", "server", "delay", "delay+confidence"];

function dice(seed: number): () => number {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** `serverFactor` is seconds of server work per second of speech. */
export function replay(segments: Segment[], rule: Rule, network: Network, sure: number, serverFactor: number): Outcome {
  const roll = dice(7), delay = new Delay(), out: Outcome = { errors: 0, words: 0, sent: 0, seconds: 0, waits: [] };
  let clock = 0;
  for (const s of segments) {
    clock += s.seconds;
    out.words += s.words;
    out.seconds += s.seconds;
    const took = network.roundTrip * (0.7 + 0.6 * roll()) + (s.seconds * BYTES) / network.upload + s.seconds * serverFactor;
    const lost = roll() < network.lost;
    const down = !!network.outage && clock % (network.outage[0] + network.outage[1]) > network.outage[0];
    if (!askServer(rule, { privateMode: false, sure: s.sure, delay: delay.expected(clock) }, { sure, delay: LATEST })) {
      delay.rest();
      out.errors += s.phoneErrors;
      continue;
    }
    out.sent += s.seconds;
    const inTime = !lost && !down && took <= LATEST;
    if (lost || down) delay.failed(clock);
    else delay.answered(took);
    if (inTime) out.waits.push(took);
    out.errors += inTime ? s.serverErrors : s.phoneErrors;
  }
  return out;
}

export function total(parts: Outcome[]): Outcome {
  return parts.reduce((a, b) => ({ errors: a.errors + b.errors, words: a.words + b.words, sent: a.sent + b.sent, seconds: a.seconds + b.seconds, waits: [...a.waits, ...b.waits] }),
    { errors: 0, words: 0, sent: 0, seconds: 0, waits: [] });
}

/** The lowest confidence limit that stays within `loss` of always asking the server, on the places given. */
export function chooseLimit(places: Segment[][], serverFactor: number, loss = 0.005): number {
  const rate = (rule: Rule, sure: number) => { const t = total(places.map((p) => replay(p, rule, NETWORKS[0]!, sure, serverFactor))); return t.errors / t.words; };
  const goal = rate("server", 1) + loss;
  for (let percent = 30; percent < 100; percent += 2) if (rate("delay+confidence", percent / 100) <= goal) return percent / 100;
  return 1;
}

if (import.meta.main) {
  const folder = new URL("../../research/kaista/", import.meta.url);
  const { serverFactor, segments } = JSON.parse(readFileSync(new URL("segments.json", folder), "utf8")) as { serverFactor: number; segments: Segment[] };
  const places = [...Map.groupBy(segments, (s) => s.place).values()];
  // A phone server is assumed to have a graphics card; the laptop's own factor is reported as well.
  const factors: [string, number][] = [["A server that needs 0.05 s per second of speech", 0.05], [`The measured 4-core machine, ${serverFactor.toFixed(2)} s per second of speech`, serverFactor]];
  const pct = (x: number) => `${(100 * x).toFixed(1)}%`;
  const sections = factors.map(([title, factor]) => {
    // Each place uses a limit chosen on the other nine, so no place is scored with a limit tuned on it.
    const limits = places.map((_, i) => chooseLimit(places.filter((_, j) => j !== i), factor));
    const rows = NETWORKS.flatMap((network) => RULES.map((rule) => {
      const parts = places.map((p, i) => replay(p, rule, network, limits[i]!, factor)), all = total(parts);
      const [low, high] = interval(parts, (x) => { const t = total(x); return t.errors / t.words; }, 1000);
      const waits = all.waits.sort((a, b) => a - b);
      return `| ${network.name} | ${rule} | ${pct(all.errors / all.words)} | ${pct(low)} to ${pct(high)} | ${pct(all.sent / all.seconds)} | ${waits.length ? `${waits[Math.floor(waits.length * 0.9)]!.toFixed(1)} s` : "none"} |`;
    }));
    const good = (rule: Rule) => total(places.map((p, i) => replay(p, rule, NETWORKS[0]!, limits[i]!, factor)));
    const always = good("server"), smart = good("delay+confidence");
    return `## ${title}\n\n| Network | Rule | Word error rate | 95% interval | Speech sent | 9 of 10 answers within |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n
On the good network, delay+confidence sends ${pct(1 - smart.sent / Math.max(always.sent, 1))} less speech than server only, and its error rate changes by ${(100 * (smart.errors / smart.words - always.errors / always.words)).toFixed(1)} points. Confidence limits chosen: ${Math.min(...limits)} to ${Math.max(...limits)}.\n`;
  });
  const report = `# The Kaista switch over three networks\n\nGenerated by \`npm run kaista\`. Do not edit by hand.\n
${segments.length} stretches of real dialect speech from ${places.length} places. Phone: Aalto's base model as int8. Server: Aalto's large model. The networks are simulated. An answer later than ${LATEST} seconds is thrown away, but still counts as sent.\n\n${sections.join("\n")}`;
  writeFileSync(new URL("report.md", folder), report);
  console.log(report);
}
