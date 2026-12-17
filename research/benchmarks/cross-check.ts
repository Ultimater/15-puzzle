// One deterministic corpus, two independent solvers. No route archive.
import { execFileSync } from "node:child_process";
import { strict as assert } from "node:assert";
import { createSolver } from "../../src/puzzle/solver/solve.ts";
import { buildTable } from "../../src/data-structures/search/grammar.ts";
import { redundantPaths } from "../../scripts/verify-rewrites.ts";
import { replay } from "../verification/board.ts";

type Sample = { Start: string; Goal: string; Route: string; Milliseconds: number };
const cwd = new URL("../", import.meta.url);
const output = execFileSync(
  "go",
  [
    "run",
    "./cmd/benchmark",
    "-json",
    "-workers",
    "1",
    "-count",
    "101",
    "-slides",
    "32",
    "-seed",
    "15",
  ],
  { cwd, encoding: "utf8" },
);
const samples: Sample[] = JSON.parse(output);
assert.equal(samples.length, 101);
const solve = createSolver(() => null, buildTable(redundantPaths()));
const decode = (text: string) => [...text].map((symbol) => parseInt(symbol, 16));
const goTimes: number[] = [];
const tsTimes: number[] = [];

for (const [index, sample] of samples.entries()) {
  const { Start, Goal, Route, Milliseconds } = sample;
  const start = decode(Start);
  const target = decode(Goal);
  const before = performance.now();
  const answer = solve(start, target);
  const duration = performance.now() - before;
  assert.equal(replay(Start, Route), Goal, Start);
  assert.equal(replay(Start, answer.route), Goal, Start);
  assert.equal(answer.moves, Route.length, Start);
  // Always validate the first board, but exclude both cold starts from timing.
  if (index === 0) continue;
  goTimes.push(Milliseconds);
  tsTimes.push(duration);
}

function report(engine: string, times: number[]) {
  times.sort((a, b) => a - b);
  console.log(engine, "p50", times[49].toFixed(3), "ms, p95", times[94].toFixed(3), "ms");
}
console.log("All 101 lengths agree. Both routes replayed for every case.");
report("Go", goTimes);
report("TypeScript", tsTimes);
