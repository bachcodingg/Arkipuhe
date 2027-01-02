import { requireNativeModule } from "expo";
import type { Frames } from "../../../src/listen/ctc.ts";

interface Speech {
  load(model: "recogniser" | "normaliser"): Promise<void>;
  recognise(sound: Uint8Array): Promise<Frames>;
  normalise(letters: number[]): Promise<Frames>;
  startListening(): void;
  stopListening(): void;
  takeSound(): Uint8Array;
  hasLanguage(language: string): Promise<boolean>;
  downloadLanguage(language: string): Promise<void>;
  translate(text: string, language: string): Promise<string>;
  say(text: string, speed: number): boolean;
  hasVoice(): boolean;
  read(key: string): string | null;
  write(key: string, value: string): void;
}

export const Speech = requireNativeModule<Speech>("ArkipuheSpeech");
