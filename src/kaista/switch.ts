/**
 * Kaista: which seconds of speech go to the server?
 *
 * The phone always recognises first and shows its result. These rules only decide
 * whether to ask for a better one. Nothing leaves the phone in private mode.
 */
export type Rule = "phone" | "server" | "delay" | "delay+confidence";

export interface Situation {
  privateMode: boolean;
  /** Chance of each word being right, from the recogniser. */
  sure: number[];
  /** Recent time for a server answer, in seconds. Infinity without a connection. */
  delay: number;
}
export interface Limits { /** Ask when the weakest word is below this. */ sure: number; /** Do not ask when answers are slower. */ delay: number }

export function askServer(rule: Rule, { privateMode, sure, delay }: Situation, limits: Limits): boolean {
  if (privateMode || rule === "phone" || sure.length === 0) return false;
  if (rule === "server") return true;
  if (delay > limits.delay) return false;
  return rule === "delay" || Math.min(...sure) < limits.sure;
}

/** Remembers how fast the server has been. A failure closes the lane, and it is tried again after a while. */
export class Delay {
  private value: number;
  private closedUntil = 0;
  constructor(first = 0.5) { this.value = first; }

  expected(now: number): number { return now < this.closedUntil ? Infinity : this.value; }
  answered(took: number): void { this.value = 0.7 * this.value + 0.3 * took; }
  failed(now: number, wait = 10): void { this.closedUntil = now + wait; }
  /** A slow lane would never be asked again, so let old slowness fade. */
  rest(): void { this.value *= 0.95; }
}
