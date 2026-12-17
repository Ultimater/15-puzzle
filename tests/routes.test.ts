import test from "node:test";
import assert from "node:assert/strict";
import { compileRoutes } from "../scripts/compile-routes.ts";
import { solvePuzzle } from "../src/adapters/data/solver.ts";
import { createPuzzleBoard } from "../src/game/session/puzzle-board.ts";
import { parseTiles, standardGoal } from "../src/data-structures/board/position.ts";

test("every compiled Arc shortcut replays without expanding proof nodes", () => {
  const model = createPuzzleBoard();
  model.goal = standardGoal;
  const counts: Record<number, number> = {};
  for (const [key, route] of Object.entries(compileRoutes())) {
    model.board = parseTiles(key);
    const result = solvePuzzle(model.board, model.goal);
    assert.equal(result.moves, route.length, key);
    assert.equal(result.expanded, 0);
    assert.ok(model.routeIsLegal(result.route), key);
    counts[result.moves] = (counts[result.moves] || 0) + 1;
  }
  assert.deepEqual(counts, { 76: 280, 77: 154, 78: 65, 79: 34, 80: 17 });
});

import { readFileSync } from "node:fs";
import { knownSolution } from "../src/adapters/data/solver.ts";

test("rotated goals match all 644 archived reference distances", () => {
  const path = new URL("../verification/antipode_reference.tsv", import.meta.url);
  const records = readFileSync(path, "utf8").trim().split(/\r?\n/);
  assert.equal(records.length, 644);
  for (const line of records) {
    const [goal, board, distance] = line.split("\t");
    const model = createPuzzleBoard();
    model.goal = parseTiles(goal);
    model.board = parseTiles(board);
    const result = knownSolution(model.board, model.goal);
    assert.equal(result?.distance, Number(distance), board);
    if (result?.word) assert.ok(model.routeIsLegal(result.word));
  }
});
