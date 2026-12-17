import { members, linesAt, group } from "../../../data-structures/lines/groups.ts";
import { swap, slide } from "../../../data-structures/board/board.ts";
import {
  contains,
  union,
  overlaps,
  without,
  includesAll,
} from "../../../data-structures/compact/sets.ts";
import { rowOf, columnOf } from "../../../data-structures/board/coordinates.ts";
import { nextCell } from "../../../data-structures/board/moves.ts";
import type { Board } from "../../../data-structures/types.ts";
import { lineHintMask, safeCompletedLines } from "../lines/lines.ts";

// The third hint works on the edge of what's left, not necessarily an
// outside edge of the original 4×4. Preserve the two currently completed safe lines.
export function thirdHintPlan(start: Board, goal: Board, required: number) {
  const safe = safeCompletedLines(start, goal, required);
  if (!includesAll(safe, required)) return null;
  let top = 0,
    bottom = 3,
    left = 0,
    right = 3;
  while (contains(safe, top)) top++;
  while (contains(safe, bottom)) bottom--;
  while (contains(safe, 4 + left)) left++;
  while (contains(safe, 4 + right)) right--;
  const blank = goal.indexOf(0);
  const edges = group(top, bottom, 4 + left, 4 + right);
  const allowed = without(without(edges, linesAt(blank)), lineHintMask(start, goal));
  return { safe, allowed, top, bottom, left, right };
}

export function checkThirdHint(start: Board, goal: Board, route: string, required: number) {
  const plan = thirdHintPlan(start, goal, required);
  if (!plan?.allowed || typeof route !== "string" || !route) return null;
  const board = start.slice(),
    original = lineHintMask(start, goal);
  let blank = board.indexOf(0);
  for (let i = 0; i < route.length; i++) {
    const p = nextCell(blank, route[i]);
    if (
      !Number.isInteger(p) ||
      rowOf(p) < plan.top ||
      rowOf(p) > plan.bottom ||
      columnOf(p) < plan.left ||
      columnOf(p) > plan.right ||
      Math.abs(rowOf(p) - rowOf(blank)) + Math.abs(columnOf(p) - columnOf(blank)) !== 1
    )
      return null;
    if (!slide(board, p)) return null;
    blank = p;
    if (board.every((tile, cell) => tile === goal[cell])) return null;
    const added = without(lineHintMask(board, goal), original);
    if (added) {
      if (
        !overlaps(added, plan.allowed) ||
        members(added).length !== 1 ||
        safeCompletedLines(board, goal, plan.safe) !== union(plan.safe, added)
      )
        return null;
      return { route: route.slice(0, i + 1), line: members(added)[0], board };
    }
    if (without(original, plan.safe) && safeCompletedLines(board, goal, plan.safe) !== plan.safe)
      return null;
  }
  return null;
}

export function solveThirdHint(start: Board, goal: Board, required: number) {
  const plan = thirdHintPlan(start, goal, required);
  if (!plan?.allowed) return null;
  const original = lineHintMask(start, goal);
  const boards = [start],
    parents = [-1],
    moves = [""],
    seen = new Set([start.join()]);
  const delta = [-4, 4, -1, 1];
  for (let i = 0; i < boards.length; i++) {
    const board = boards[i],
      blank = board.indexOf(0);
    for (let d = 0; d < 4; d++) {
      const p = blank + delta[d];
      if (
        rowOf(p) < plan.top ||
        rowOf(p) > plan.bottom ||
        columnOf(p) < plan.left ||
        columnOf(p) > plan.right ||
        Math.abs(rowOf(p) - rowOf(blank)) + Math.abs(columnOf(p) - columnOf(blank)) !== 1
      )
        continue;
      const next = board.slice();
      swap(next, blank, p);
      const added = without(lineHintMask(next, goal), original);
      if (added || next.every((tile, cell) => tile === goal[cell])) {
        if (!overlaps(added, plan.allowed) || members(added).length !== 1) continue;
        let route = "UDLR"[d];
        for (let j = i; parents[j] >= 0; j = parents[j]) route = moves[j] + route;
        const checked = checkThirdHint(start, goal, route, required);
        if (checked) return checked;
        continue; // Never continue past an incidental completion or a win.
      }
      if (without(original, plan.safe) && safeCompletedLines(next, goal, plan.safe) !== plan.safe)
        continue;
      const key = next.join();
      if (seen.has(key)) continue;
      seen.add(key);
      boards.push(next);
      parents.push(i);
      moves.push("UDLR"[d]);
    }
  }
  return null;
}
