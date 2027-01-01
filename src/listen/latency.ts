/**
 * How long until the first caption? Feeds recordings through the real caption loop.
 *
 *     node src/listen/latency.ts MODEL.onnx AUDIO_FOLDER OUT_FOLDER [longest sentence in seconds]
 *
 * The clock is simulated: sound arrives in real time, and each recognition costs its
 * measured time, multiplied to stand in for slower phones. Needs `npm install --no-save onnxruntime-node`.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { Captioner, RATE, settings, type Caption } from "./captioner.ts";
import type { Frames } from "./ctc.ts";

const [model, folder, out] = process.argv.slice(2) as [string, string, string];
if (process.argv[5]) settings.longest = Number(process.argv[5]);
const ort = await import("onnxruntime-node" as string);
const session = await ort.InferenceSession.create(model, { intraOpNumThreads: 4 });

async function recognise(sound: Float32Array): Promise<Frames> {
  const { logits } = await session.run({ sound: new ort.Tensor("float32", sound, [1, sound.length]) });
  const [, steps, choices] = logits.dims as [number, number, number], scores = logits.data as Float32Array;
  const best: number[] = [], chance: number[] = [];
  for (let s = 0; s < steps; s++) {
    let top = 0, sum = 0;
    for (let i = 1; i < choices; i++) if (scores[s * choices + i]! > scores[s * choices + top]!) top = i;
    for (let i = 0; i < choices; i++) sum += Math.exp(scores[s * choices + i]! - scores[s * choices + top]!);
    best.push(top);
    chance.push(1 / sum);
  }
  return { best, chance };
}

function readWav(path: string): Float32Array {
  const bytes = readFileSync(path), start = bytes.indexOf("data") + 8;
  return Float32Array.from({ length: (bytes.length - start) >> 1 }, (_, i) => bytes.readInt16LE(start + i * 2) / 32768);
}

/** Seconds from the start of each sentence to its first words on the screen, and all final captions. */
async function play(sound: Float32Array, slower: number, onlyFinal = false) {
  const captioner = new Captioner(), piece = RATE / 10;
  const started = new Map<number, number>(), waits: number[] = [], finals: Caption[] = [];
  let now = 0, fed = 0, id = 0, busy = 0;
  const feed = () => {
    while (fed < sound.length && fed / RATE <= now - 0.1) {
      const was = captioner.isSpeaking;
      captioner.push(sound.subarray(fed, fed + piece));
      fed += piece;
      // Speech is noticed after 3 loud frames, so it began about 0.1 s before the end of this piece.
      if (!was && captioner.isSpeaking) started.set(id, fed / RATE - 0.1);
    }
  };
  while (fed < sound.length) {
    feed();
    const job = captioner.next();
    if (!job) { now += 0.1; continue; }
    const taken = now, before = performance.now();
    // Early captions do not change the final ones, so the word score can skip them.
    const frames = onlyFinal && !job.last ? { best: [], chance: [] } : await recognise(job.sound);
    const took = ((performance.now() - before) / 1000) * slower;
    now += took;
    busy += took;
    const caption = captioner.finish(job, frames, took);
    if (caption.words.length && started.has(job.id)) {
      waits.push(now - started.get(job.id)!);
      started.delete(job.id);
    }
    if (job.last) {
      finals.push(caption);
      id = job.id + 1;
      // A sentence cut for length goes straight on, and its next part has been waiting since the cut.
      if (captioner.isSpeaking) started.set(id, taken);
    }
  }
  return { waits, finals, load: busy / (sound.length / RATE) };
}

const files = readdirSync(folder).filter((f) => f.endsWith(".wav")).sort();
const sounds = files.map((f) => readWav(join(folder, f)));
mkdirSync(out, { recursive: true });
await recognise(sounds[0]!.subarray(0, RATE));
const rows: string[] = [];
// One minute of each recording: the wait does not depend on more.
for (const slower of [1, 3, 5, 10]) {
  const results = [];
  for (const sound of sounds) results.push(await play(sound.subarray(0, 60 * RATE), slower));
  const waits = results.flatMap((r) => r.waits).sort((a, b) => a - b), at = (q: number) => waits[Math.floor(waits.length * q)]!.toFixed(1);
  const share = waits.filter((w) => w <= 2).length / waits.length, load = results.reduce((s, r) => s + r.load, 0) / results.length;
  rows.push(`| ${slower === 1 ? "As measured" : `${slower} times slower`} | ${waits.length} | ${at(0.5)} s | ${at(0.9)} s | ${(share * 100).toFixed(0)}% | ${(load * 100).toFixed(0)}% |`);
}
const captions = [];
for (const [i, sound] of sounds.entries()) {
  const { finals } = await play(sound, 0, true);
  captions.push(JSON.stringify({ file: basename(files[i]!, ".wav"), words: finals.flatMap((c) => c.words.map((w) => w.text)) }));
}
writeFileSync(join(out, "captions.jsonl"), captions.join("\n") + "\n");
const table = `| Machine | Sentences | Middle wait | 9 of 10 within | Within 2 s | Time spent recognising |\n| --- | --- | --- | --- | --- | --- |\n${rows.join("\n")}\n`;
writeFileSync(join(out, "latency.md"), table);
console.log(table);
