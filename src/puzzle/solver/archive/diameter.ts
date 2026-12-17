import type { Board } from "../../../data-structures/types.ts";
import { steps, swap, hex } from "../../../data-structures/board/board.ts";
import { orient, translateRoute } from "./symmetry.ts";

export function createArchive(archive: Record<string, string>, antipodes: (string | number)[][]) {
  const encode = (board: Board) => board.map((tile) => hex[tile]).join("");

  // A goal can put its blank in a corner, along an edge, or in the interior.
  // Rotate and reflect to a representative square, then relabel tiles by goal order.
  function normalize(board: Board, goal: Board) {
    const blank = goal.indexOf(0);
    const outerRow = blank < 4 || blank >= 12;
    const outerColumn = blank % 4 === 0 || blank % 4 === 3;
    const representative = [10, 1, 15][Number(outerRow) + Number(outerColumn)];
    const transform = orient(blank, representative);
    const inverse: number[] = [];
    const labels: number[] = [];
    for (let cell = 0; cell < 16; cell++) {
      const mapped = transform(cell);
      inverse[mapped] = cell;
      labels[goal[cell]] =
        mapped === representative ? 0 : mapped < representative ? mapped + 1 : mapped;
    }
    return { normalized: inverse.map((cell) => labels[board[cell]]), inverse, representative };
  }

  function longestRoute(board: Board, representative: number) {
    const key = encode(board);
    const entry = antipodes.find(([square, start]) => square === representative && start === key);
    return entry ? String(entry[2]) : null;
  }

  // The archived reference counts cover all non-reversing one- and two-slide
  // neighbors of the 80-move boards. A distance alone still requires a route.
  function nearbyDistance(board: Board, representative: number) {
    const blank = board.indexOf(0);
    for (const first of steps[blank]) {
      const neighbor = board.slice();
      swap(neighbor, blank, first.to);
      if (longestRoute(neighbor, representative)) return 79;
      for (const second of steps[first.to]) {
        if (second.to === blank) continue;
        const next = neighbor.slice();
        swap(next, first.to, second.to);
        if (longestRoute(next, representative)) return 78;
      }
    }
    return null;
  }

  return function knownSolution(board: Board, goal: Board) {
    const { normalized, inverse, representative } = normalize(board, goal);
    const archived = representative === 15 ? archive[encode(normalized)] : undefined;
    const path = archived ?? longestRoute(normalized, representative);
    if (path) return { distance: path.length, word: translateRoute(normalized, path, inverse) };
    const distance = nearbyDistance(normalized, representative);
    return distance ? { distance, word: null } : null;
  };
}
