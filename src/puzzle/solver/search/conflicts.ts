import type { Board } from "../../../data-structures/types.ts";
import { rowOf, columnOf } from "../../../data-structures/board/coordinates.ts";

// Tiles that stay in their home line cannot pass each other. Keep the
// longest increasing subsequence. Each remaining tile must leave and return.
// Example: ranks [2,0,1] can keep [0,1], so the penalty is two slides.
export function lanePenalty(board: Board, home: Board, column: boolean, line: number) {
  let orderKey = 0;
  for (let offset = 0; offset < 4; offset++) {
    const cell = column ? offset * 4 + line : line * 4 + offset;
    const tile = board[cell];
    if (tile === 0) continue;
    const target = home[tile];
    if ((column ? columnOf(target) : rowOf(target)) !== line) continue;
    const rank = column ? rowOf(target) : columnOf(target);
    // Digits 1 through 4 preserve leading zero ranks.
    orderKey = orderKey * 5 + rank + 1;
  }
  return penalties[orderKey];
}

// Only four distinct ranks exist. Compute every ordering once per worker.
const penalties = new Uint8Array(5 ** 4);
recordOrders([], 0);
function recordOrders(order: number[], key: number) {
  penalties[key] = 2 * (order.length - longestOrderedRun(order));
  for (let rank = 0; rank < 4; rank++) {
    if (!order.includes(rank)) recordOrders([...order, rank], key * 5 + rank + 1);
  }
}

function longestOrderedRun(order: number[]) {
  const lengths: number[] = [];
  for (const rank of order) {
    let best = 1;
    for (let i = 0; i < lengths.length; i++) {
      if (order[i] < rank) best = Math.max(best, lengths[i] + 1);
    }
    lengths.push(best);
  }
  return Math.max(0, ...lengths);
}
