import { goalVariants } from "../symmetry/goals.ts";
import { moves, replay, orderedGoal } from "../verification/board.ts";
import assert from "node:assert/strict";

export type Witness = [number, string, string];

// Reconstruct the historical labels. Distance 80 is an input assumption.
// A two-step neighbor has lower bound 78. The fixture assigns 78 to
// distinct second-ring boards. This traversal alone cannot prove that upper bound.
export function references(seeds: Witness[]) {
  const records = new Map<string, number>();
  for (const [blank, start, path] of seeds) {
    assert.equal(path.length, 80);
    assert.equal(replay(start, path), orderedGoal(blank));
    for (const { goal, board } of goalVariants(start, blank)) {
      const queue = [{ position: board, depth: 0 }];
      for (const { position, depth } of queue) {
        const key = goal + "\t" + position;
        const distance = 80 - depth;
        if ((records.get(key) ?? 0) >= distance) continue;
        records.set(key, distance);
        if (depth === 2) continue;
        for (const move of moves) {
          const next = replay(position, move);
          if (next) queue.push({ position: next, depth: depth + 1 });
        }
      }
    }
  }
  return [...records].map(([key, value]) => key + "\t" + value).sort();
}
