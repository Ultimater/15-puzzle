import assert from "node:assert/strict";
import { buildTable } from "../../src/data-structures/search/grammar.ts";
import { createSolver } from "../../src/puzzle/solver/solve.ts";
import { redundantPaths } from "../../scripts/verify-rewrites.ts";
import { replay } from "../verification/board.ts";

// Both runs disable archive lookups. Measure recursive visits, including
// trial searches, so a cache hit cannot masquerade as faster search.
const cases: [string, string, number][] = [
  ["063427b85dcfa9e1", "123456789abcdef0", 26],
  ["b287134fd90a56ec", "123456789abc0def", 39],
  ["24c3a9d85e106f7b", "123456789abc0def", 46],
  ["9362d785a1ceb04f", "123456789abc0def", 49],
];
const decode = (board: string) => [...board].map((tile) => parseInt(tile, 16));
for (const [label, rules] of [
  ["baseline", []],
  ["pruned", redundantPaths()],
] as const) {
  const solve = createSolver(() => null, buildTable([...rules]));
  for (const [start, goal, expected] of cases) {
    const begin = performance.now();
    const result = solve(decode(start), decode(goal));
    const elapsed = performance.now() - begin;
    assert.equal(result.moves, expected);
    assert.equal(replay(start, result.route), goal);
    console.log(label, start, expected, result.expanded, "visits", elapsed.toFixed(1), "ms");
  }
}
