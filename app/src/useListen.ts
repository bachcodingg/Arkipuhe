import { useCallback, useEffect, useRef, useState } from "react";
import type { Language } from "../../src/help/explain.ts";
import { Captioner, type Job } from "../../src/listen/captioner.ts";
import type { HeardWord } from "../../src/listen/ctc.ts";
import { toPairs } from "../../src/listen/pairs.ts";
import { encode } from "../../src/normaliser/learned.ts";
import type { WordPair } from "../../src/normaliser/index.ts";
import alphabet from "../../ml/normaliser/normaliser.json";
import { Speech } from "../modules/speech";

export interface Line { id: number; pairs: WordPair[]; translation: string; final: boolean; /** Average, 0 to 1 */ sure: number }
export type State = "starting" | "ready" | "failed";
const KEPT = 30;

function toFloats(bytes: Uint8Array): Float32Array {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return Float32Array.from({ length: bytes.byteLength >> 1 }, (_, i) => view.getInt16(i * 2, true) / 32768);
}
function toBytes(sound: Float32Array): Uint8Array {
  const view = new DataView(new ArrayBuffer(sound.length * 2));
  sound.forEach((s, i) => view.setInt16(i * 2, Math.max(-32768, Math.min(32767, Math.round(s * 32768))), true));
  return new Uint8Array(view.buffer);
}

/** Runs the caption loop: microphone → recogniser → standard Finnish → translation. */
export function useListen(language: Language, listening: boolean, translate: boolean) {
  const [state, setState] = useState<State>("starting");
  const [lines, setLines] = useState<Line[]>([]);
  const settings = useRef({ language, translate });
  settings.current = { language, translate };
  const nextId = useRef(0);

  useEffect(() => {
    Promise.all([Speech.load("recogniser"), Speech.load("normaliser")]).then(() => setState("ready"), () => setState("failed"));
  }, []);

  const show = useCallback(async (id: number, heard: HeardWord[], final: boolean) => {
    if (!heard.length) return;
    const frames = await Speech.normalise(encode(heard.map((w) => w.text), alphabet));
    const pairs = toPairs(heard, frames, alphabet);
    const sure = heard.reduce((sum, w) => sum + w.sure, 0) / heard.length;
    setLines((old) => [...old.filter((l) => l.id !== id), { id, pairs, final, sure, translation: old.find((l) => l.id === id)?.translation ?? "" }]
      .sort((a, b) => a.id - b.id).slice(-KEPT));
    if (!settings.current.translate) return;
    const standard = pairs.map((p) => p.standard).join(" ");
    // A caption without its translation is still useful, so a failure here stays quiet.
    const translation = await Speech.translate(standard, settings.current.language).catch(() => "");
    setLines((old) => old.map((l) => (l.id === id && l.pairs === pairs ? { ...l, translation } : l)));
  }, []);

  useEffect(() => {
    if (!listening || state !== "ready") return;
    const captioner = new Captioner(), first = nextId.current;
    let busy = false;
    const run = async (job: Job) => {
      busy = true;
      try {
        const started = Date.now();
        const caption = captioner.finish(job, await Speech.recognise(toBytes(job.sound)), (Date.now() - started) / 1000);
        nextId.current = Math.max(nextId.current, first + caption.id + 1);
        await show(first + caption.id, caption.words, caption.final);
      } catch {
        setState("failed");
      }
      busy = false;
    };
    try {
      Speech.startListening();
    } catch {
      setState("failed");
      return;
    }
    const timer = setInterval(() => {
      const sound = Speech.takeSound();
      if (sound.byteLength) captioner.push(toFloats(sound));
      const job = busy ? undefined : captioner.next();
      if (job) void run(job);
    }, 100);
    return () => {
      clearInterval(timer);
      Speech.stopListening();
      const rest = captioner.stop();
      if (rest) void run(rest);
    };
  }, [listening, state, show]);

  const type = useCallback((text: string) =>
    show(nextId.current++, (text.toLocaleLowerCase("fi").match(/[\p{L}\p{N}]+/gu) ?? []).map((word) => ({ text: word, sure: 1 })), true), [show]);
  return { state, lines, type };
}
