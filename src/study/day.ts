/** Days as 2027-01-31, in the phone's own time zone. */
export function day(date = new Date()): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}
/** Noon keeps the sum right when the clocks change. */
export function addDays(from: string, count: number): string {
  const [y, m, d] = from.split("-").map(Number);
  return day(new Date(y!, m! - 1, d! + count, 12));
}
