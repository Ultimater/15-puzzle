import { members, outerLines, targets } from "../../../data-structures/lines/groups.ts";
import { include, contains, without, includesAll } from "../../../data-structures/compact/sets.ts";
import { rowOf, columnOf } from "../../../data-structures/board/coordinates.ts";
import { slide } from "../../../data-structures/board/board.ts";
import { nextCell } from "../../../data-structures/board/moves.ts";
import type { Board } from "../../../data-structures/types.ts";

// A hint targets one line, not a shortest solution of the full puzzle.
export function lineHintMask(board: Board, goal: Board) {
  let mask = 0;
  for (let i = 0; i < 4; i++) {
    let row = true,
      column = true;
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j,
        b = j * 4 + i;
      row = row && goal[a] !== 0 && board[a] === goal[a];
      column = column && goal[b] !== 0 && board[b] === goal[b];
    }
    if (row) mask = include(mask, i);
    if (column) mask = include(mask, 4 + i);
  }
  return mask;
}

// Treat marked lines as immovable. Peel only from the outside of the
// remaining rectangle, so an isolated interior line never gets marked.
export function safeCompletedLines(board: Board, goal: Board, previous = 0) {
  const matched = lineHintMask(board, goal);
  let top = 0,
    bottom = 3,
    left = 0,
    right = 3,
    marked = 0;
  while (without(matched, marked)) {
    const edges = [
      [top, top + 1, bottom, left, right],
      [bottom, top, bottom - 1, left, right],
      [4 + left, top, bottom, left + 1, right],
      [4 + right, top, bottom, left, right - 1],
    ];
    // Keep still-valid progress ahead of newly completed lines.
    edges.sort((a, b) => Number(contains(previous, b[0])) - Number(contains(previous, a[0])));
    const next = edges.find(
      ([line, a, b, c, d]) =>
        contains(without(matched, marked), line) && rectangleReachesGoal(board, goal, a, b, c, d),
    );
    if (!next) break;
    let line;
    [line, top, bottom, left, right] = next;
    marked = include(marked, line);
  }
  return marked;
}

export function rectangleReachesGoal(
  board: Board,
  goal: Board,
  top: number,
  bottom: number,
  left: number,
  right: number,
) {
  const goalOrder: number[] = [],
    startOrder = [];
  let startBlank = -1,
    goalBlank = -1;
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const p = row * 4 + col;
      if (goal[p]) goalOrder.push(goal[p]);
      else goalBlank = p;
      if (board[p]) startOrder.push(board[p]);
      else startBlank = p;
    }
  }
  if (startBlank < 0 || goalBlank < 0) return false;
  // On a strip, the blank can slide freely, but numbered tiles cannot pass.
  if (top === bottom || left === right) {
    return startOrder.every((tile, i) => tile === goalOrder[i]);
  }
  // A rectangular sliding puzzle with both dimensions >= 2 is reachable
  // exactly when the permutation parity (including blank) matches blank color.
  const order = new Int8Array(16);
  order.fill(-1);
  goalOrder.forEach((tile, i) => {
    order[tile] = i;
  });
  const permutation = startOrder.map((tile) => order[tile]);
  const width = right - left + 1;
  const index = (p: number) => (rowOf(p) - top) * width + columnOf(p) - left;
  const color = (p: number) => rowOf(p) + columnOf(p);
  // Inserting the blank adds the parity of the change in its linear index.
  let parity = index(startBlank) + index(goalBlank) + color(startBlank) + color(goalBlank);
  for (let i = 0; i < permutation.length; i++) {
    if (permutation[i] < 0) return false;
    for (let j = i + 1; j < permutation.length; j++)
      parity += Number(permutation[i] > permutation[j]);
  }
  return parity % 2 === 0;
}

export function cornerHintTargets(goal: Board, firstLine: number | null) {
  return targets(goal.indexOf(0), firstLine);
}

export function checkLineHint(start: Board, goal: Board, route: string, allowed = outerLines) {
  if (typeof route !== "string" || !route) return null;
  const board = start.slice(),
    old = lineHintMask(start, goal);
  let z = board.indexOf(0);
  for (let i = 0; i < route.length; i++) {
    const n = nextCell(z, route[i]);
    if (!slide(board, n)) return null;
    z = n;
    const mask = lineHintMask(board, goal),
      added = without(mask, old);
    if (!includesAll(mask, old)) return null;
    if (added) {
      if (members(added).length !== 1 || board.every((tile, p) => tile === goal[p])) return null;
      const line = members(added)[0];
      // A completed interior line can partition the remaining workspace.
      if (!(contains(allowed, line) && contains(outerLines, line))) return null;
      return { route: route.slice(0, i + 1), line, board };
    }
  }
  return null;
}
