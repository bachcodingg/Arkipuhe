import { writeFileSync } from "node:fs";
import { toCss } from "./tokens.ts";
writeFileSync(new URL("../../design/tokens.css", import.meta.url), toCss());
