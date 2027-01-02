export type Status = "pass" | "fail" | "not enough people yet" | "not enough items yet";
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

/** Weeks 15 to 16: 10 testers each finish 5 review days. */
export function reviewGate(rows: Row[]): Gate {
  const scored = rows.map((row) => {
    if (!/^\d+$/.test(row.days_finished ?? "")) throw new Error(`Review: ${row.participant} needs a number in days_finished`);
    return { ...row, five: Number(row.days_finished) >= 5 ? "yes" : "no" };
  });
  return gate("Review", scored, "five", 10, 10);
}

/** Weeks 17 to 18: a Finnish speaker, who does not see our level, gives the same one for 80% of the items. */
export function itemGate(rows: Row[], levels: Map<string, string>): Gate {
  const notes: string[] = [], all = ["A1", "A2", "B1", "B2"];
  const done = rows.filter((row) => row.level);
  for (const row of done) {
    if (!levels.has(row.number ?? "")) throw new Error(`Items: there is no number ${row.number}`);
    if (!all.includes(row.level!)) throw new Error(`Items: number ${row.number} needs A1, A2, B1 or B2, not "${row.level}"`);
  }
  const yes = done.filter((row) => levels.get(row.number!) === row.level).length;
  for (const level of all) {
    const ours = done.filter((row) => levels.get(row.number!) === level);
    if (ours.length) notes.push(`${level}: ${ours.filter((row) => row.level === level).length} of ${ours.length} agreed`);
  }
  const odd = done.filter((row) => row.natural === "no").length;
  if (odd) notes.push(`${odd} do not sound natural`);
  const passMark = Math.ceil(levels.size * 0.8);
  const status: Status = done.length < levels.size ? "not enough items yet" : yes >= passMark ? "pass" : "fail";
  return { name: "Items", people: done.length, needed: levels.size, yes, passMark, status, notes };
}
