import test from "node:test";
import assert from "node:assert/strict";
import { positions, slide } from "../src/data-structures/board/board.ts";
import { standardGoal } from "../src/data-structures/board/position.ts";
import { lanePenalty } from "../src/puzzle/solver/search/conflicts.ts";
import { createSolver } from "../src/puzzle/solver/solve.ts";
import { buildTable } from "../src/data-structures/search/grammar.ts";
import { stateKey, slideTrackedTile } from "../src/data-structures/search/tracked.ts";
import { reachableCells } from "../src/data-structures/compact/grid.ts";
import { include, singleton, without } from "../src/data-structures/compact/sets.ts";
import { group, members, linesAt } from "../src/data-structures/lines/groups.ts";

test("3 1 2 requires one tile to leave the row and return", () => {
  const board = standardGoal.slice();
  board.splice(0, 4, 3, 1, 2, 0);
  board[15] = 4;
  assert.equal(lanePenalty(board, positions(standardGoal), false, 0), 2);
});
test("a slide cannot wrap between rows", () => {
  const board = standardGoal.slice();
  assert.ok(slide(board, 11));
  const before = board.slice();
  assert.equal(slide(board, 12), false);
  assert.deepEqual(board, before);
});
test("a tracked tile trades places with the blank", () => {
  const key = stateKey(5, [4, 2, 7, 9]);
  assert.equal(slideTrackedTile(key, 4), stateKey(4, [5, 2, 7, 9]));
  assert.equal(slideTrackedTile(key, 6), stateKey(6, [4, 2, 7, 9]));
});
test("a blank at top right excludes the first row and last column", () => {
  assert.deepEqual(members(without(group(0, 3, 4, 7), linesAt(3))), [3, 4]);
});
test("the blank can follow an L-shaped path in either direction", () => {
  const expected = include(include(singleton(0), 1), 5);
  for (const blank of [0, 1, 5])
    assert.equal(reachableCells(blank, singleton(0), singleton(1)), expected);
});

test("without the archive or pruning rules, shortest lengths agree with breadth-first search", () => {
  const solve = createSolver(() => null, buildTable([]));
  const queue = [{ board: standardGoal, depth: 0 }];
  const seen = new Set([standardGoal.join()]);
  for (const { board, depth } of queue) {
    assert.equal(solve(board, standardGoal).moves, depth);
    if (depth === 7) continue;
    const blank = board.indexOf(0);
    for (const offset of [-4, 4, -1, 1]) {
      const cell = blank + offset;
      if (cell < 0 || cell >= 16) continue;
      if (Math.abs(offset) === 1 && Math.floor(cell / 4) !== Math.floor(blank / 4)) continue;
      const child = board.slice();
      child[blank] = child[cell];
      child[cell] = 0;
      if (seen.has(child.join())) continue;
      seen.add(child.join());
      queue.push({ board: child, depth: depth + 1 });
    }
  }
  assert.equal(seen.size, 414);
});
