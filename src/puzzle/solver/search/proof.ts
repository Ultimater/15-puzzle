import { rowOf, columnOf } from "../../../data-structures/board/coordinates.ts";
import type { Board } from "../../../data-structures/types.ts";
import { steps, distances, swap, manhattan } from "../../../data-structures/board/board.ts";
import { lanePenalty } from "./conflicts.ts";
import { reverseRoute } from "../archive/symmetry.ts";
import { canReachTiles } from "./pruning.ts";

// A trial may exhaust its quota. Only a completed search can rule out a length.
const found = 1;
const exhausted = 0;
const interrupted = -1;
const connectivityCheckDepth = 22;
function createProofSearch({
  start,
  goal,
  at,
  home,
  budget,
  rewrite,
}: {
  start: Board;
  goal: Board;
  at: Board;
  home: Board;
  rewrite: Int16Array;
  budget: { expanded: number };
}) {
  function searchDirection(limit: number, reversed: boolean, quota = Infinity) {
    const board = Array.from(reversed ? goal : start);
    const targetHome = reversed ? at : home,
      word: string[] = [];
    const initialVisits = budget.expanded,
      initialDistance = manhattan(board, targetHome);
    const rowCosts: number[] = [];
    const columnCosts: number[] = [];
    let initialPenalty = 0;
    for (let i = 0; i < 4; i++) {
      rowCosts[i] = lanePenalty(board, targetHome, false, i);
      columnCosts[i] = lanePenalty(board, targetHome, true, i);
      initialPenalty += rowCosts[i] + columnCosts[i];
    }
    let remainingQuota = quota;

    function visit(
      blank: number,
      previous: number,
      movesLeft: number,
      remainingDistance: number,
      penalty: number,
      suffix: number,
    ): number {
      if (remainingQuota-- <= 0) return interrupted;
      budget.expanded++;

      if (remainingDistance + penalty > movesLeft) return exhausted;
      if (!remainingDistance) return found;
      if (
        movesLeft <= connectivityCheckDepth &&
        movesLeft - remainingDistance <= 2 &&
        !canReachTiles(board, blank, targetHome, movesLeft - remainingDistance)
      )
        return exhausted;
      if (!movesLeft) return exhausted;

      // Numbered tile order is unchanged along the slide's own line.
      // Only the two perpendicular lanes can change their penalties.
      for (let distanceChange = -1; distanceChange <= 1; distanceChange += 2) {
        // Distance alone cannot fit this slide, whatever happens to lane cost.
        if (remainingDistance + distanceChange >= movesLeft) break;
        for (const edge of steps[blank]) {
          const nextCell = edge.to;
          if (nextCell === previous) continue;
          const target = targetHome[board[nextCell]];
          if (distances[blank][target] - distances[nextCell][target] !== distanceChange) continue;
          const nextSuffix = rewrite[suffix + edge.code];
          if (nextSuffix < 0) continue;
          const state = trySlide(
            blank,
            nextCell,
            target,
            movesLeft,
            remainingDistance + distanceChange,
            penalty,
            nextSuffix,
          );
          if (state === found) {
            word[limit - movesLeft] = edge.dir;
            return found;
          }
          if (state === interrupted) return interrupted;
        }
      }
      return exhausted;
    }
    // Mutate and restore a single board. Recursion allocates no child boards.
    function trySlide(
      blank: number,
      nextCell: number,
      target: number,
      movesLeft: number,
      nextDistance: number,
      penalty: number,
      nextSuffix: number,
    ): number {
      const horizontalSlide = rowOf(blank) === rowOf(nextCell);
      const penaltiesOnAxis = horizontalSlide ? columnCosts : rowCosts;
      const lane = horizontalSlide ? columnOf(target) : rowOf(target);
      const affected =
        lane === (horizontalSlide ? columnOf(blank) : rowOf(blank)) ||
        lane === (horizontalSlide ? columnOf(nextCell) : rowOf(nextCell));
      const previousPenalty = penaltiesOnAxis[lane];
      swap(board, blank, nextCell);
      // Only the moved tile's goal lane can gain or lose an eligible tile.
      if (affected) penaltiesOnAxis[lane] = lanePenalty(board, targetHome, horizontalSlide, lane);
      const state = visit(
        nextCell,
        blank,
        movesLeft - 1,
        nextDistance,
        penalty - previousPenalty + penaltiesOnAxis[lane],
        nextSuffix,
      );
      swap(board, blank, nextCell);
      if (affected) penaltiesOnAxis[lane] = previousPenalty;
      return state;
    }

    const status = visit(reversed ? home[0] : at[0], -1, limit, initialDistance, initialPenalty, 0);
    const path = word.join("");
    const spent = budget.expanded - initialVisits;
    return {
      status,
      route: status === found ? (reversed ? reverseRoute(path) : path) : null,
      spent,
    };
  }

  let searchBackward: boolean | null = null,
    directionHint: boolean | null = null;
  function prove(limit: number) {
    // A fast rejection close to Manhattan can favor the wrong direction.
    // For continuous solves, wait for a more informative depth before locking in.
    if (searchBackward === null) {
      const scoutBudget = 12288;
      const forward = searchDirection(limit, false, scoutBudget);
      if (forward.status === found) return forward;
      const backward = searchDirection(limit, true, scoutBudget);
      if (backward.status === found) return backward;
      if (forward.status === exhausted && backward.status === exhausted) {
        const smaller = Math.min(forward.spent, backward.spent);
        // Keep clear evidence from a fully finished cutoff even when
        // it was too small to commit the subsequent search direction.
        if (smaller >= 2048 && 2 * Math.max(forward.spent, backward.spent) >= 3 * smaller)
          directionHint = backward.spent < forward.spent;
        if (smaller >= 4096) searchBackward = backward.spent < forward.spent;
        return backward.spent < forward.spent ? backward : forward;
      }
      if (forward.status === exhausted || backward.status === exhausted) {
        searchBackward = backward.status === exhausted;
        return searchBackward ? backward : forward;
      }
      // Neither scout proved anything. Keep the established degree
      // advantage; use learned evidence only to break an even tie.
      const fromDegree = steps[at[0]].length,
        goalDegree = steps[home[0]].length;
      return searchDirection(
        limit,
        fromDegree === goalDegree ? directionHint === true : goalDegree < fromDegree,
      );
    }
    return searchDirection(limit, searchBackward);
  }
  return prove;
}
export { createProofSearch };
