/** Reads a small CSV file with a header. Supports double quotes, "" and commas inside quotes. */
export function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [[]];
  let cell = "", quoted = false;
  const input = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!;
    if (quoted) {
      if (ch === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === "," || ch === "\n") {
      rows.at(-1)!.push(cell.trim());
      cell = "";
      if (ch === "\n") rows.push([]);
    } else cell += ch;
  }
  if (quoted) throw new Error("A quote is never closed");
  rows.at(-1)!.push(cell.trim());
  const [header = [], ...body] = rows.filter((r) => r.some((c) => c !== ""));
  return body.map((r, i) => {
    if (r.length !== header.length) throw new Error(`Row ${i + 1}: ${r.length} cells, expected ${header.length}`);
    return Object.fromEntries(header.map((name, c) => [name, r[c]!]));
  });
}
