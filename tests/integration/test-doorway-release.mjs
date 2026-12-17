import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => readFileSync(new URL(name, import.meta.url));
const page = read("../../dist/index.html").toString();
assert.ok(read("../../dist/assets/app.js").includes("Shortest solution: "));
assert.doesNotMatch(page, /<textarea|<pre id="(?:debug|console)|id="test-panel"/i);
import { solvePuzzle as solve } from "../../src/adapters/data/solver.ts";
const board = (x) => Array.from(x, (c) => parseInt(c, 16));
for (const [start, goal, moves] of [
  ["2781fe5930bad4c6", "21e9f78c4ba630d5", 27],
  ["5cd71efb68390a24", "12e5a68704cdf39b", 41],
  ["1023456789abcdef", "5063124789abcdef", 8],
  ["1023456789abcdef", "2063451789abcdef", 10],
]) {
  const b = board(start),
    g = board(goal);
  const r = solve(b, g);
  assert.equal(r.exact, true);
  assert.equal(r.moves, moves);
  assert.equal(r.route.length, moves);
  assert.equal(r.lower, moves);
  for (const s of r.route) {
    const z = b.indexOf(0),
      x = z + { U: -4, D: 4, L: -1, R: 1 }[s];
    assert.ok(
      x >= 0 && x < 16 && Math.abs((x >> 2) - (z >> 2)) + Math.abs((x & 3) - (z & 3)) === 1,
    );
    [b[z], b[x]] = [b[x], b[z]];
  }
  assert.deepEqual(b, g);
  console.log(start + ": replayed " + moves + " shortest moves");
}
