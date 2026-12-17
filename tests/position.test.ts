import test from "node:test";
import assert from "node:assert/strict";
import {
  parseTiles,
  standardGoal,
  swapTiles,
  validatePosition,
} from "../src/data-structures/board/position.ts";
import { positionLink, readLink } from "../src/adapters/browser/links.ts";

const board = swapTiles(standardGoal, 14, 15);
const goal = standardGoal;
const base = "https://example.org/demo/?session=private#other";

test("paste rows, commas or compact hexadecimal", () => {
  for (const text of [
    goal.join(),
    goal.join(" "),
    "123456789abcdef0",
    "1 2 3 4\n5 6 7 8\n9 10 11 12\n13 14 15 0",
  ]) {
    assert.deepEqual(parseTiles(text), goal);
  }
});
test("invalid tile sets are rejected", () => {
  for (const text of [
    "",
    "1,2,3",
    goal.join() + ",0",
    goal.join().replace("15", "16"),
    goal.join().replace("15", "14"),
  ]) {
    assert.throws(() => parseTiles(text));
  }
});
test("parity is relative to the chosen goal; editing never changes the original", () => {
  const alternate = swapTiles(goal, 0, 1);
  assert.throws(() => validatePosition(alternate.join(), goal.join()), /Unreachable/);
  assert.deepEqual(validatePosition(alternate.join(), alternate.join()).board, alternate);
  assert.equal(goal[0], 1);
});
test("copy links include both boards and omit unrelated history", () => {
  const link = positionLink(base, { board, goal });
  assert.doesNotMatch(link, /session|#|solve=/);
  assert.deepEqual(readLink(link + "&solve=1"), { board, goal });
  assert.deepEqual(readLink(link.replace("?", "#") + "&solve=1"), { board, goal });
});
test("legacy hashes and standard-goal links still work", () => {
  assert.equal(readLink(base), null);
  assert.deepEqual(readLink(base.split("#")[0] + "#puzzle=" + board), { board, goal });
});
test("compact links preserve both standard and custom goals", () => {
  for (const target of [goal, board]) {
    const position = { board, goal: target };
    const link = positionLink(base, position, true);
    assert.ok(link.length < positionLink(base, position).length);
    assert.deepEqual(readLink(link), position);
    assert.doesNotMatch(link, /solve=|#/);
  }
});
