import { rowOf, columnOf } from "../../../data-structures/board/coordinates.ts";
import type { Board } from "../../../data-structures/types.ts";
import { steps, flip } from "../../../data-structures/board/board.ts";

// Eight ways to view the board, in a stable order for archive lookups.
const views = [
  (row: number, col: number) => [row, col],
  (row: number, col: number) => [col, row],
  (row: number, col: number) => [3 - row, col],
  (row: number, col: number) => [3 - col, row],
  (row: number, col: number) => [row, 3 - col],
  (row: number, col: number) => [col, 3 - row],
  (row: number, col: number) => [3 - row, 3 - col],
  (row: number, col: number) => [3 - col, 3 - row],
];
export function orient(blank: number, representative: number) {
  for (const view of views) {
    function transform(cell: number) {
      const [row, col] = view(rowOf(cell), columnOf(cell));
      return row * 4 + col;
    }
    if (transform(blank) === representative) return transform;
  }
  throw Error("No matching board orientation");
}

function translateRoute(board: Board, word: string, map: Board) {
  let at = board.indexOf(0),
    out = "";
  for (const m of word) {
    const e = steps[at].find((x) => x.dir === m);
    if (!e) throw Error("Invalid path");
    const moved = steps[map[at]].find((x) => x.to === map[e.to]);
    if (!moved) throw Error("Invalid symmetry");
    out += moved.dir;
    at = e.to;
  }
  return out;
}

function reverseRoute(word: string) {
  let out = "";
  for (let i = word.length - 1; i >= 0; i--) out += flip[word[i]];
  return out;
}

export { translateRoute, reverseRoute };
