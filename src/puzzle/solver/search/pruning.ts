import type { Board } from "../../../data-structures/types.ts";
import { steps, distances } from "../../../data-structures/board/board.ts";
import { include, union, singleton, includesAll } from "../../../data-structures/compact/sets.ts";
import { reachableCells } from "../../../data-structures/compact/grid.ts";

// An edge is identified by its left or upper endpoint. For each tile,
// collect the edges it could cross on a route within its travel budget.
function possibleEdges(from: number, to: number, extraSlides: number) {
  let horizontal = 0,
    vertical = 0;
  const limit = distances[from][to] + extraSlides;
  for (let start = 0; start < 16; start++) {
    for (const { to: end } of steps[start]) {
      if (start >= end) continue;
      const forward = distances[from][start] + 1 + distances[end][to];
      const reverse = distances[from][end] + 1 + distances[start][to];
      if (Math.min(forward, reverse) > limit) continue;
      if (end === start + 1) horizontal = include(horizontal, start);
      else vertical = include(vertical, start);
    }
  }
  return { horizontal, vertical };
}

function buildRoutes(extraSlides: number) {
  return steps.map((_, from) => steps.map((_, to) => possibleEdges(from, to, extraSlides)));
}

const direct = buildRoutes(0);
const detours = buildRoutes(2);

// With two spare slides, at most one tile can take a detour. The blank
// must still be able to reach every misplaced tile and its own destination.
export function canReachTiles(board: Board, blank: number, home: Board, spareSlides: number) {
  let required = singleton(home[0]);
  let horizontal = 0,
    vertical = 0;
  for (let cell = 0; cell < 16; cell++) {
    const tile = board[cell];
    if (!tile || home[tile] === cell) continue;
    required = include(required, cell);
    const edges = direct[cell][home[tile]];
    horizontal = union(horizontal, edges.horizontal);
    vertical = union(vertical, edges.vertical);
  }
  if (includesAll(reachableCells(blank, horizontal, vertical), required)) return true;
  if (spareSlides < 2) return false;
  for (let cell = 0; cell < 16; cell++) {
    const tile = board[cell];
    if (!tile) continue;
    const extra = detours[cell][home[tile]];
    const reached = reachableCells(
      blank,
      union(horizontal, extra.horizontal),
      union(vertical, extra.vertical),
    );
    if (includesAll(reached, required)) return true;
  }
  return false;
}
