import { test } from "node:test";
import assert from "node:assert/strict";
import { solvePuzzle } from "../src/adapters/data/solver.ts";
import { parseTiles, standardGoal } from "../src/data-structures/board/position.ts";
import { createPuzzleBoard } from "../src/game/session/puzzle-board.ts";

const cases: [string, string, number][] = [
  ["123456789abcdef0", "123456789abcdef0", 0],
  ["123456789abcde0f", "123456789abcdef0", 1],
  ["1234568c9a07debf", "123456789abcde0f", 5],
  ["12345678c0abd9ef", "123456789a0bcdef", 5],
  ["12345a6897bcdef0", "123456789abcdef0", 8],
  ["127356b49a8cde0f", "123456789abcdef0", 9],
  ["123450679eb8dfac", "123456789abcdef0", 10],
  ["1234567890bcdefa", "123456789abcdef0", 11],
  ["1374628c59ebdaf0", "123456789abcdef0", 14],
  ["12036b7459f8daec", "123456789abcdef0", 14],
  ["123456709a8fdebc", "123456789abcdef0", 16],
  ["063427b85dcfa9e1", "123456789abcdef0", 26],
  ["b287134fd90a56ec", "123456789abc0def", 39],
  ["24c3a9d85e106f7b", "123456789abc0def", 46],
  ["9362d785a1ceb04f", "123456789abc0def", 49],
  ["e7631ac9f08d45b2", "123456789abcd0ef", 59],
  ["a15ebd9c46f37802", "1234560789abcdef", 60],
  ["0c9dfbae37254861", "123456789abcdef0", 80],
];
for (const [start, goal, distance] of cases) {
  test(`solve ${start} in ${distance} moves`, () => {
    const model = createPuzzleBoard();
    model.board = parseTiles(start);
    model.goal = parseTiles(goal);
    const result = solvePuzzle(model.board, model.goal);
    assert.equal(result.moves, distance);
    assert.equal(result.route.length, distance);
    assert.ok(model.routeIsLegal(result.route));
    assert.deepEqual(model.board, parseTiles(start));
  });
}

test("reject swapped tiles before searching", () => {
  assert.throws(() => solvePuzzle(parseTiles("213456789abcdef0"), standardGoal), /unreachable/);
});
