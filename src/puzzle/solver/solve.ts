import type { Board, Solution } from "../../data-structures/types.ts";
import {
  distances,
  maxSlides,
  positions,
  match,
  replay,
  reachable,
  manhattan,
} from "../../data-structures/board/board.ts";
import { createProofSearch } from "./search/proof.ts";

/** Every successful return includes a shortest route that replays to the requested goal. */
export function createSolver(
  knownSolution: (board: Board, goal: Board) => { distance: number; word: string | null } | null,
  rewrite: Int16Array,
) {
  return function solvePuzzle(start: Board, goal: Board): Solution {
    const at = positions(start);
    const home = positions(goal);
    const parity = distances[at[0]][home[0]] % 2;
    if (!reachable(start, home, parity)) throw Error("This goal is unreachable from the puzzle.");

    const budget = { expanded: 0 };
    function finish(route: string): Solution {
      const end = replay(start, route);
      if (!end || !match(end, goal)) throw Error("Solution failed replay.");
      return {
        route,
        moves: route.length,
        lower: route.length,
        exact: true,
        expanded: budget.expanded,
      };
    }

    if (match(start, goal)) return finish("");
    const known = knownSolution(start, goal);
    if (known?.word) return finish(known.word);

    // Manhattan distance counts required slides. Extra detours always come in pairs.
    const upper = maxSlides - parity;
    const base = manhattan(start, home);
    const lower = known?.distance ?? base;
    const prove = createProofSearch({ start, goal, at, home, budget, rewrite });

    // Each slide changes the blank's checkerboard color. Skip impossible lengths.
    for (let limit = lower; limit <= upper; limit += 2) {
      const proof = prove(limit);
      if (proof.route !== null) return finish(proof.route);
      if (proof.status < 0) throw Error("Search was interrupted.");
    }
    throw Error("No route satisfied the computed bounds.");
  };
}
