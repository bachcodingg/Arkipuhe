import { useSyncExternalStore } from "react";
import type { Levels, Peeks } from "../../src/study/level.ts";
import { newProgress, type Progress } from "../../src/study/review.ts";
import type { SavedWord } from "../../src/study/types.ts";
import { Speech } from "../modules/speech";

/** Everything the app remembers. It stays on the phone. */
interface Stored {
  words: SavedWord[];
  progress: Progress;
  levels: Levels;
  peeks: Peeks;
  event: { situation: string; date: string } | null;
  /** No level suggestion before this day. */
  quietUntil: string;
}
const START: Stored = { words: [], progress: newProgress(), levels: { listening: "A2", reading: "A2" }, peeks: { level: "A2", shown: 0, opened: 0 }, event: null, quietUntil: "" };

const cache: Partial<Stored> = {}, watchers = new Set<() => void>();
export function get<K extends keyof Stored>(key: K): Stored[K] {
  if (!(key in cache)) {
    const text = Speech.read(key);
    cache[key] = text === null ? START[key] : JSON.parse(text) as Stored[K];
  }
  return cache[key] as Stored[K];
}
export function set<K extends keyof Stored>(key: K, value: Stored[K]): void {
  cache[key] = value;
  Speech.write(key, JSON.stringify(value));
  watchers.forEach((tell) => tell());
}
const watch = (tell: () => void) => { watchers.add(tell); return () => watchers.delete(tell); };
export const useStored = <K extends keyof Stored>(key: K): Stored[K] => useSyncExternalStore(watch, () => get(key));
