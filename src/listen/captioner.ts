import { toWords, type Frames, type HeardWord } from "./ctc.ts";

export const RATE = 16_000;
const FRAME = 480; // 30 ms
const seconds = (s: number) => Math.round(s * RATE);

export const settings = {
  /** Sound kept from before speech was noticed, so the first consonant is not cut. */
  lead: 0.3,
  /** Shortest sound worth recognising. */
  first: 0.9,
  /** The recogniser fails on less than this, so shorter pieces get silence added. */
  shortest: 0.5,
  /** New sound needed before the same sentence is recognised again. */
  step: 0.8,
  /** Silence that ends a sentence. */
  pause: 0.6,
  /** A sentence is cut here at the latest, at the quietest moment of its last 3 seconds. */
  longest: 12,
  /** Speech is this many times louder than the background. */
  louder: 3,
};

export interface Job { id: number; sound: Float32Array; /** No more sound will join this sentence. */ last: boolean }
export interface Caption { id: number; words: HeardWord[]; final: boolean }

/**
 * Decides what to recognise and when. It owns no clock and no microphone: push sound
 * in, take a job out, run it, hand back the result. The phone and the speed test use
 * the same loop, so a measured delay is the delay of this code.
 */
export class Captioner {
  private sound = new Float32Array(seconds(settings.longest + 20));
  private length = 0;
  private checked = 0;
  private floor = 0;
  private speaking = false;
  private quiet = 0;
  private loudFrames = 0;
  private done = 0;
  private id = 0;
  private lastTook = 0;

  /** Adds microphone sound, from -1 to 1. */
  push(chunk: Float32Array): void {
    if (this.length + chunk.length > this.sound.length) {
      const wider = new Float32Array((this.length + chunk.length) * 2);
      wider.set(this.sound.subarray(0, this.length));
      this.sound = wider;
    }
    this.sound.set(chunk, this.length);
    this.length += chunk.length;
    while (this.checked + FRAME <= this.length) this.listen();
    if (!this.speaking) this.drop(Math.max(0, this.checked - seconds(settings.lead)));
  }

  get isSpeaking(): boolean { return this.speaking; }

  /** The next piece to recognise, or nothing yet. */
  next(): Job | undefined {
    if (!this.speaking) return undefined;
    const ended = this.quiet >= seconds(settings.pause);
    if (ended || this.length >= seconds(settings.longest)) {
      const cut = ended ? Math.max(0, Math.min(this.length, this.length - this.quiet + seconds(0.2))) : this.quietest();
      const job = { id: this.id, sound: this.take(cut), last: true };
      this.drop(cut);
      this.id++;
      this.done = 0;
      this.speaking = !ended;
      if (ended) this.loudFrames = this.quiet = 0;
      return job;
    }
    // A slow phone recognises less often, and in the end only once a sentence. Resting twice as long
    // as the last piece took leaves room for the next sentence to start at once.
    const step = Math.max(settings.step, this.lastTook * 3);
    const needed = this.done === 0 ? seconds(settings.first) : this.done + seconds(step);
    if (this.length < needed) return undefined;
    this.done = this.length;
    return { id: this.id, sound: this.sound.slice(0, this.length), last: false };
  }

  finish(job: Job, frames: Frames, took: number): Caption {
    this.lastTook = took;
    return { id: job.id, words: toWords(frames), final: job.last };
  }

  /** Ends the sentence at once, for Pause. */
  stop(): Job | undefined {
    const job = this.speaking ? { id: this.id++, sound: this.take(this.length), last: true } : undefined;
    this.drop(this.length);
    this.speaking = false;
    this.quiet = this.loudFrames = this.done = 0;
    return job;
  }

  private take(count: number): Float32Array {
    const sound = new Float32Array(Math.max(count, seconds(settings.shortest)));
    sound.set(this.sound.subarray(0, count));
    return sound;
  }

  private loudness(from: number): number {
    let sum = 0;
    for (let i = from; i < from + FRAME; i++) sum += this.sound[i]! ** 2;
    return Math.sqrt(sum / FRAME);
  }

  private listen(): void {
    const loud = this.loudness(this.checked);
    this.checked += FRAME;
    // The background level falls fast and rises slowly, so speech does not lift it.
    this.floor = this.floor === 0 ? loud : loud < this.floor ? this.floor * 0.8 + loud * 0.2 : this.floor * 1.003;
    const isSpeech = loud > Math.max(this.floor * settings.louder, 0.003);
    if (isSpeech) {
      this.loudFrames++;
      this.quiet = 0;
      if (this.loudFrames >= 3) this.speaking = true;
    } else {
      if (!this.speaking) this.loudFrames = 0;
      this.quiet += FRAME;
    }
  }

  private quietest(): number {
    let best = this.length - FRAME, least = Infinity;
    for (let at = this.length - seconds(3); at + FRAME <= this.length; at += FRAME) {
      const loud = this.loudness(at);
      if (loud < least) [best, least] = [at, loud];
    }
    return best + FRAME / 2;
  }

  private drop(count: number): void {
    if (count <= 0) return;
    this.sound.copyWithin(0, count, this.length);
    this.length -= count;
    this.checked = Math.max(0, this.checked - count);
  }
}
