import { readFileSync } from "node:fs";

export function parseRoutes(text: string) {
  const lines = text.replace(/\r?\n$/, "").split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    if (!/^[URDL]{80}$/.test(line)) {
      throw new Error("Expected 80 blank moves (U, R, D, L) on line " + (index + 1));
    }
  }
  return lines;
}

export function readRoutes() {
  const source = new URL("../../data/routes.txt", import.meta.url);
  return parseRoutes(readFileSync(source, "utf8"));
}
