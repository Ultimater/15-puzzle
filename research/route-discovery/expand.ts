import { gunzipSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { orderedGoal, replay } from "../verification/board.ts";
import assert from "node:assert/strict";

const seed = new URL("./packed80/routes.gz", import.meta.url);
const opposite: Record<string, string> = { U: "D", D: "U", R: "L", L: "R" };
const reflected: Record<string, string> = { U: "L", L: "U", D: "R", R: "D" };

export function readSeed() {
  const raw = gunzipSync(readFileSync(seed)).toString("ascii");
  assert.match(raw, /^[URDL]+$/);
  assert.equal(raw.length, 7805 * 80);
  return raw.match(/.{80}/g)!;
}

function variants(path: string) {
  const mirror = [...path].map((move) => reflected[move]).join("");
  return [path, [...path].reverse().join(""), mirror, [...mirror].reverse().join("")];
}

// Reversing the letters creates a new candidate word. Undoing a path
// requires reversing AND inverting each move. These are distinct operations.
export function expand(words: string[]) {
  const seen = new Set<string>();
  const starts = new Map<string, number>();
  const suffixes = new Map<string, string>();
  const goal = orderedGoal(15);
  for (const word of words) {
    for (const path of variants(word)) {
      assert.ok(!seen.has(path), "duplicate route");
      seen.add(path);
      const undo = [...path]
        .reverse()
        .map((move) => opposite[move])
        .join("");
      let board = replay(goal, undo);
      assert.ok(board);
      starts.set(board, (starts.get(board) ?? 0) + 1);
      for (let offset = 0; offset <= 4; offset++) {
        const suffix = path.slice(offset);
        const previous = suffixes.get(board);
        if (previous) assert.equal(previous.length, suffix.length);
        else suffixes.set(board, suffix);
        board = replay(board, path[offset]);
        assert.ok(board);
      }
    }
  }
  return { starts, suffixes, total: seen.size };
}
