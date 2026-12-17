import { rowOf, columnOf } from "./coordinates.ts";
import type { Board } from "../types.ts";
import { adjacent, nextCell } from "./moves.ts";

export function slide(board: Board, cell: number) {
  const blank = board.indexOf(0);
  if (!Number.isInteger(cell) || cell < 0 || cell >= 16 || !adjacent(blank, cell)) return false;
  swap(board, blank, cell);
  return true;
}

const hex = "0123456789abcdef";
const flip: Record<string, string> = { U: "D", D: "U", L: "R", R: "L" };
const maxSlides = 80;

// Precompute legal moves and pairwise distances for this fixed grid.
// Direction codes follow the same clockwise order as the rewrite table.
const cells = Array.from({ length: 16 }, (_, cell) => cell);
const steps = cells.map(legalMoves);
const distances = cells.map((from) =>
  cells.map((to) => Math.abs(rowOf(from) - rowOf(to)) + Math.abs(columnOf(from) - columnOf(to))),
);
function legalMoves(blank: number) {
  const moves = [];
  for (const dir of "UDLR") {
    const to = nextCell(blank, dir);
    if (to < 0 || to >= 16 || !adjacent(blank, to)) continue;
    moves.push({ to, dir, code: "URDL".indexOf(dir) });
  }
  return moves;
}

// A board maps square to tile. This inverse maps tile to square.
function positions(board: Board) {
  if (!board || board.length !== 16) throw new Error("Expected sixteen tiles.");
  const at: number[] = [];
  const seen = new Set<number>();
  for (let i = 0; i < 16; i++) {
    const tile = board[i];
    if (!Number.isInteger(tile) || tile < 0 || tile > 15 || seen.has(tile)) {
      throw new Error("Use each tile from 0 to 15 exactly once.");
    }
    seen.add(tile);
    at[tile] = i;
  }
  return at;
}

function match(a: Board, b: Board) {
  for (let i = 0; i < 16; i++) if (a[i] !== b[i]) return false;
  return true;
}

function swap(board: Board, a: number, b: number) {
  const tile = board[b];
  board[b] = board[a];
  board[a] = tile;
}

function replay(board: Board, word: string) {
  const next = Array.from(board);
  let blank = next.indexOf(0);
  for (const dir of word) {
    const step = steps[blank].find(function (edge) {
      return edge.dir === dir;
    });
    if (!step) return null;
    swap(next, blank, step.to);
    blank = step.to;
  }
  return next;
}

function reachable(board: Board, home: Board, parity: number) {
  let odd = 0;
  for (let i = 0; i < 16; i++) {
    for (let j = 0; j < i; j++) if (home[board[j]] > home[board[i]]) odd = 1 - odd;
  }
  return odd === parity;
}

function manhattan(board: Board, home: Board) {
  let cost = 0;
  for (let i = 0; i < 16; i++) {
    if (board[i]) cost += distances[i][home[board[i]]];
  }
  return cost;
}

export {
  steps,
  distances,
  flip,
  maxSlides,
  positions,
  match,
  swap,
  replay,
  reachable,
  manhattan,
  hex,
};
