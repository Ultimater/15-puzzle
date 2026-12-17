import type { Board } from "../types.ts";
import { rowOf } from "./coordinates.ts";
import { swap } from "./board.ts";

export function readBoard(input: string) {
  const tiles = (input || "").split(",");
  const result = [],
    seen = new Set();
  for (const cell of tiles) {
    const t = cell.trim() === "" ? -1 : Number(cell);
    if (!Number.isInteger(t) || t < 0 || t > 15 || seen.has(t)) {
      throw new Error("Use each tile from 0 to 15 exactly once.");
    }
    result.push(t);
    seen.add(t);
  }
  if (result.length !== 16) throw new Error("Each board must contain 16 tiles.");
  return result;
}

export function parity(board: Board) {
  let p = rowOf(board.indexOf(0));
  for (let i = 0; i < 16; i++)
    for (let j = i + 1; j < 16; j++) {
      if (board[j] && board[j] < board[i]) p++;
    }
  return p % 2;
}

export function orderedGoal(blank: number) {
  let tile = 1;
  return Array.from({ length: 16 }, (_, i) => (i === blank ? 0 : tile++));
}

export const standardGoal = orderedGoal(15);

export function parseTiles(text: string) {
  const value = text.trim();
  if (/^[0-9a-f]{16}$/i.test(value)) {
    return readBoard([...value].map((tile) => parseInt(tile, 16)).join());
  }
  return readBoard(value.replace(/\s*,\s*/g, ",").replace(/\s+/g, ","));
}

export function validatePosition(start: string, target: string) {
  const board = parseTiles(start);
  const goal = parseTiles(target);
  if (parity(board) !== parity(goal)) {
    throw Error("Unreachable goal. Swap two numbered tiles on the Start board.");
  }
  return { board, goal };
}

export function swapTiles(tiles: Board, first: number, second: number) {
  const result = tiles.slice();
  swap(result, first, second);
  return result;
}
