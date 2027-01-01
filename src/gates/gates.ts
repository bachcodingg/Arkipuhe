export type Status = "pass" | "fail" | "not enough people yet";
export interface Gate { name: string; people: number; needed: number; yes: number; passMark: number; status: Status; notes: string[] }

type Row = Record<string, string>;

function gate(name: string, rows: Row[], column: string, needed: number, passMark: number): Gate {
  const ids = new Set<string>();
  for (const row of rows) {
    const id = row.participant ?? "";
    if (!id || ids.has(id)) throw new Error(`${name}: missing or repeated participant "${id}"`);
    ids.add(id);
    if (row[column] !== "yes" && row[column] !== "no") throw new Error(`${name}: ${id} needs yes or no in ${column}`);
  }
  const yes = rows.filter((r) => r[column] === "yes").length;
  // The mark is a share, so an eleventh interview cannot make it easier to pass.
  const passed = yes / rows.length >= passMark / needed;
  const status: Status = rows.length < needed ? "not enough people yet" : passed ? "pass" : "fail";
  return { name, people: rows.length, needed, yes, passMark, status, notes: [] };
}

/** Weeks 1 to 2: 6 of 10 describe the problem without being prompted, across the four levels. */
export function interviewGate(rows: Row[]): Gate {
  const result = gate("Interviews", rows, "unprompted_problem", 10, 6);
  const missing = ["A1", "A2", "B1", "B2"].filter((level) => !rows.some((r) => r.level === level));
  if (missing.length) result.notes.push(`Nobody interviewed yet at ${missing.join(", ")}`);
  if (missing.length && result.status === "pass") result.status = "not enough people yet";
  return result;
}

/** Week 3: 4 of 5 find Listen on the paper sketches without help. */
export const sketchGate = (rows: Row[]): Gate => gate("Paper sketches", rows, "found_listen", 5, 4);

const TASKS = ["understand_now", "save_word", "prepare", "ask_back", "review", "first_use"];

/** Week 4: 4 of 5 finish all six tasks in the prototype. */
export function prototypeGate(rows: Row[]): Gate {
  const scored = rows.map((row) => {
    for (const task of TASKS) if (row[task] !== "yes" && row[task] !== "no") throw new Error(`Prototype: ${row.participant} needs yes or no in ${task}`);
    return { ...row, all: TASKS.every((task) => row[task] === "yes") ? "yes" : "no" };
  });
  const result = gate("Prototype", scored, "all", 5, 4);
  for (const task of TASKS) {
    const missed = rows.filter((row) => row[task] === "no").length;
    if (missed) result.notes.push(`${missed} did not finish ${task}`);
  }
  return result;
}

/** Week 11: in a café, 4 of 5 repeat the meaning of at least 8 in 10 sentences. */
export function cafeGate(rows: Row[]): Gate {
  const scored = rows.map((row) => {
    const right = Number(row.sentences_right);
    if (!row.sentences_right || !Number.isInteger(right) || right < 0 || right > 10) throw new Error(`Café: ${row.participant} needs 0 to 10 in sentences_right`);
    return { ...row, understood: right >= 8 ? "yes" : "no" };
  });
  return gate("Café", scored, "understood", 5, 4);
}
