import assert from "node:assert/strict";
import {
  lineHintMask,
  cornerHintTargets,
  checkLineHint,
  safeCompletedLines,
} from "../../src/puzzle/hints/lines/lines.ts";
import { solveCornerHint, solveLineHint } from "../../src/puzzle/hints/search/corner.ts";
import { solveThirdHint, checkThirdHint } from "../../src/puzzle/hints/search/third.ts";
const B = Array.from({ length: 16 }, (_, i) => (i + 1) % 16);
const mask = (a, b) =>
  a.reduce(
    (m, x, i) =>
      m |
      (b[i] !== 0 && a.every((t, j) => j >> 2 !== i >> 2 || (b[j] !== 0 && t === b[j]))
        ? 1 << (i >> 2)
        : 0) |
      (b[i] !== 0 && a.every((t, j) => j % 4 !== i % 4 || (b[j] !== 0 && t === b[j]))
        ? 16 << i % 4
        : 0),
    0,
  );
const step = (a, z, d) => {
  const q = z + { L: -1, R: 1, U: -4, D: 4 }[d];
  assert.ok(q >= 0 && q < 16 && Math.abs((q % 4) - (z % 4)) + Math.abs((q >> 2) - (z >> 2)) === 1);
  [a[q], a[z]] = [a[z], a[q]];
  return q;
};
let rng = 75142;
const roll = (n) => {
  rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
  return Math.floor((rng / 4294967296) * n);
};
const neighbor = (z, d) => z + { L: -1, R: 1, U: -4, D: 4 }[d];
function scramble(g, n) {
  const a = [...g];
  let z = a.indexOf(0),
    last = -1;
  for (let i = 0; i < n; i++) {
    const ds = [..."UDLR"].filter((d) => {
      const p = neighbor(z, d);
      return (
        p >= 0 &&
        p < 16 &&
        p !== last &&
        Math.abs((p % 4) - (z % 4)) + Math.abs((p >> 2) - (z >> 2)) === 1
      );
    });
    const w = z;
    z = step(a, z, ds[roll(ds.length)]);
    last = w;
  }
  return a;
}
let ready = 0,
  unavailable = 0,
  fixture;
const missesByCompleted = {};
const started = performance.now();
for (let b = 0; b < 16; b++)
  for (let i = 0; i < 100; i++) {
    const g = Array.from({ length: 16 }, (_, i) => (i === b ? 0 : i + (i < b ? 1 : 0)));
    const a = scramble(g, i < 50 ? 70 + i : (i % 25) + 1),
      res = solveLineHint(a, g);
    const before = mask(a, g);
    assert.equal(lineHintMask(a, g), before);
    if (!res) {
      unavailable++;
      const completed = before.toString(2).replace(/0/g, "").length;
      missesByCompleted[completed] = (missesByCompleted[completed] || 0) + 1;
      continue;
    }
    ready++;
    assert.ok([0, 3, 4, 7].includes(res.line), "only board edges are eligible");
    const out = [...a];
    let z = out.indexOf(0);
    for (let k = 0; k < res.route.length; k++) {
      z = step(out, z, res.route[k]);
      const now = mask(out, g);
      assert.equal(now & before, before, "keep completed lines");
      assert.equal(
        now & ~before,
        k === res.route.length - 1 ? 1 << res.line : 0,
        "one completion only, on final move",
      );
      assert.notEqual(out.join(), g.join(), "never solves board");
    }
    assert.ok(checkLineHint(a, g, res.route));
    fixture ??= { start: a, goal: g, route: res.route, line: res.line };
  }
const oneAway = [...B];
step(oneAway, 15, "L");
assert.equal(solveLineHint(oneAway, B), null);
assert.equal(checkLineHint(oneAway, B, "R"), null);
assert.equal(checkLineHint(oneAway, B, "Q"), null);
const middle = [...B];
let z = 15;
for (const d of "LUU") z = step(middle, z, d);
assert.equal(
  checkLineHint(middle, B, "DDR"),
  null,
  "a worker route cannot complete an interior line",
);
assert.equal(
  solveLineHint(middle, B),
  null,
  "no unsafe fallback when only an interior completion is possible",
);
const edge = [...B];
z = 15;
for (const d of "UUU") z = step(edge, z, d);
const tooLong = checkLineHint(edge, B, "DDD");
assert.equal(tooLong?.route, "D", "stop at the top row before later middle completions");
assert.equal(
  solveLineHint(edge, B)?.line,
  0,
  "one available edge is sufficient even if other unfinished lines are interior",
);
assert.ok(ready >= 1400);
console.log(
  JSON.stringify({
    tried: 1600,
    ready,
    unavailable,
    missesByCompleted,
    elapsed: Math.round(performance.now() - started),
    fixture,
  }),
);

let madeCorner = 0,
  thirdSuccess = 0;
for (let b = 0; b < 16; b++)
  for (let i = 0; i < 32; i++) {
    const g = Array.from({ length: 16 }, (_, j) => (j === b ? 0 : j + (j < b ? 1 : 0)));
    const a = scramble(g, 80 + i);
    const first = solveCornerHint(a, g, null);
    assert.ok(first, "first hint on a fresh scramble");
    const next = solveCornerHint(first.board, g, first.line);
    if (!next) continue;
    madeCorner++;
    assert.notEqual(next.line < 4, first.line < 4, "two hints are perpendicular");
    assert.equal((1 << next.line) & cornerHintTargets(g, first.line), 1 << next.line);
    assert.equal(
      lineHintMask(next.board, g) & ((1 << first.line) | (1 << next.line)),
      (1 << first.line) | (1 << next.line),
    );
    assert.equal(lineHintMask(next.board, g) & ~lineHintMask(first.board, g), 1 << next.line);
    assert.notEqual(next.board.join(), g.join());
    const required = (1 << first.line) | (1 << next.line);
    const third = solveThirdHint(next.board, g, required);
    if (!third) continue;
    thirdSuccess++;
    const board = [...next.board];
    let z = board.indexOf(0);
    const original = mask(board, g),
      safe = safeCompletedLines(board, g, required);
    for (let i = 0; i < third.route.length; i++) {
      z = step(board, z, third.route[i]);
      assert.notEqual(board.join(), g.join(), "third hint never wins");
      assert.equal(mask(board, g) & required, required, "third hint preserves the hinted corner");
      assert.equal(mask(board, g) & ~original, i + 1 === third.route.length ? 1 << third.line : 0);
      assert.equal(
        safeCompletedLines(board, g, safe),
        safe | (i + 1 === third.route.length ? 1 << third.line : 0),
      );
    }
    assert.ok(checkThirdHint(next.board, g, third.route, required));
  }
assert.ok(madeCorner >= 500);
console.log(
  "Perpendicular hints tested on 512 scrambles across all goal blank squares; corners:",
  madeCorner,
);

assert.ok(thirdSuccess >= 500);
assert.equal(
  checkThirdHint(oneAway, B, "R", 1 | 16),
  null,
  "an already nearly solved board may not win through a hint",
);
assert.equal(
  solveThirdHint(oneAway, B, 1 | 16),
  null,
  "no extra line is forced when no safe hint exists",
);
console.log("Third hints verified on all moves of", thirdSuccess, "three-hint scrambles.");
