import { rowOf } from "../src/data-structures/board/coordinates.ts";
import { readFileSync } from "node:fs";

// Arc stores 7,805 representative paths, each ending at the standard goal.
// Undo each path to recover its start. A suffix of a shortest path is shortest.
const step: Record<string, number> = { U: -4, R: 1, D: 4, L: -1 };
const transpose: Record<string, string> = { U: "L", L: "U", R: "D", D: "R" };

function recordSuffixes(routes: Map<string, string>, moves: string[]) {
  const board = [..."123456789abcdef0"];
  let blank = 15;
  for (let i = 79; i >= 0; i--) {
    const previous = blank - step[moves[i]];
    if (
      previous < 0 ||
      previous > 15 ||
      (Math.abs(previous - blank) === 1 && rowOf(previous) !== rowOf(blank))
    ) {
      throw Error("Invalid Arc path");
    }
    board[blank] = board[previous];
    board[previous] = "0";
    blank = previous;
    if (i > 4) continue;
    const key = board.join("");
    if (routes.has(key) && routes.get(key)?.length !== 80 - i) throw Error("Inconsistent distance");
    if (!routes.has(key)) routes.set(key, moves.slice(i).join(""));
  }
}

export function compileRoutes() {
  const raw = readFileSync(new URL("../data/routes.txt", import.meta.url), "utf8").replace(
    /\s/g,
    "",
  );
  if (raw.length !== 7805 * 80) throw Error("Incomplete route archive");
  const routes = new Map<string, string>();
  for (let i = 0; i < raw.length; i += 80) {
    const moves = [...raw.slice(i, i + 80)];
    for (const path of [moves, moves.map((move) => transpose[move])]) {
      recordSuffixes(routes, path);
      recordSuffixes(routes, path.reverse());
    }
  }
  return Object.fromEntries(routes);
}
