import assert from "node:assert/strict";
import { safeCompletedLines, rectangleReachesGoal } from "../../src/puzzle/hints/lines/lines.ts";
const goal = Array.from({ length: 16 }, (_, i) => (i + 1) % 16);
const placed = (...tail) => goal.slice(0, 12).concat(tail);
assert.equal(
  safeCompletedLines(placed(13, 0, 14, 15), goal),
  0x17,
  "safe three-cell corridor survives",
);
assert.equal(
  safeCompletedLines(placed(14, 15, 13, 0), goal),
  3,
  "wrong corridor tile order prevents third row",
);
assert.equal(
  safeCompletedLines(placed(14, 13, 15, 0), goal),
  0,
  "bad parity also prevents freezing outside rows on typed unsolvable boards",
);
const isolated = goal.slice();
[isolated[1], isolated[8], isolated[9]] = [isolated[8], isolated[9], isolated[1]];
assert.equal(safeCompletedLines(isolated, goal) & 2, 0, "do not celebrate an isolated middle row");
const transpose = (board) => board.map((_, i) => board[(i & 3) * 4 + (i >> 2)]);
assert.equal(safeCompletedLines(transpose(placed(13, 0, 14, 15)), transpose(goal)), 0x71);
assert.equal(safeCompletedLines(transpose(placed(14, 15, 13, 0)), transpose(goal)), 0x30);

let checked = 0;
for (const [h, w] of [
  [1, 3],
  [3, 1],
  [1, 4],
  [4, 1],
  [2, 2],
  [2, 3],
  [3, 2],
  [2, 4],
  [4, 2],
]) {
  const cells = Array.from(
    { length: h * w },
    (_, i) => (Math.floor(i / w) + 4 - h) * 4 + (i % w) + 4 - w,
  );
  const cellsToBoard = (seq) => {
    const b = goal.slice();
    cells.forEach((p, i) => {
      b[p] = seq[i];
    });
    return b;
  };
  const good = cells.map((p) => goal[p]);
  const queue = [good],
    reachable = new Set([good.join()]);
  for (let i = 0; i < queue.length; i++) {
    const z = queue[i].indexOf(0);
    for (let n = 0; n < cells.length; n++) {
      if (Math.abs(Math.floor(n / w) - Math.floor(z / w)) + Math.abs((n % w) - (z % w)) !== 1)
        continue;
      const next = queue[i].slice();
      [next[n], next[z]] = [next[z], next[n]];
      const k = next.join();
      if (!reachable.has(k)) {
        reachable.add(k);
        queue.push(next);
      }
    }
  }
  function verify(n) {
    if (n === good.length) {
      assert.equal(
        rectangleReachesGoal(cellsToBoard(good), goal, 4 - h, 3, 4 - w, 3),
        reachable.has(good.join()),
      );
      checked++;
      return;
    }
    for (let j = n; j < good.length; j++) {
      [good[n], good[j]] = [good[j], good[n]];
      verify(n + 1);
      [good[n], good[j]] = [good[j], good[n]];
    }
  }
  verify(0);
}
console.log(
  "Reachability matched independent legal-move BFS on " +
    checked +
    " strip/rectangle arrangements.",
);
