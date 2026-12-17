import { group, outerLines } from "../../../data-structures/lines/groups.ts";
import { contains, without } from "../../../data-structures/compact/sets.ts";
import { createFrontier, directions } from "../../../data-structures/search/frontier.ts";
import {
  stateKey,
  tilePattern,
  patternFor,
  blankOf,
  slideTrackedTile,
} from "../../../data-structures/search/tracked.ts";
import type { Board } from "../../../data-structures/types.ts";
import { lineHintMask, cornerHintTargets, checkLineHint } from "../lines/lines.ts";
import { steps, distances, swap } from "../../../data-structures/board/board.ts";

export function solveLineHint(start: Board, goal: Board, allowed = outerLines) {
  const old = lineHintMask(start, goal),
    frozen = [];
  const lines = [];
  let remaining = 0;
  const neighbors = steps.map((edges) =>
    Array.from(directions, (letter) => edges.find((edge) => edge.dir === letter)?.to ?? -1),
  );
  for (let i = 0; i < 8; i++) {
    const cells = Array.from({ length: 4 }, (_, j) => (i < 4 ? i * 4 + j : j * 4 + i - 4));
    if (contains(old, i)) {
      for (const p of cells) frozen[p] = true;
    } else if (cells.every((p) => goal[p] !== 0)) {
      remaining++;
      if (!contains(allowed, i) || !contains(outerLines, i)) continue;
      // Prefer the nearest available outside line.
      const score = cells.reduce(
        (total, cell) => total + distances[cell][start.indexOf(goal[cell])],
        0,
      );
      lines.push({ cells, score });
    }
  }
  // Filling the last numbered line while preserving all others solves the
  // whole board: all 15 numbered squares then match.
  if (!lines.length || remaining < 2) return null;
  lines.sort((a, b) => a.score - b.score);
  for (const row of neighbors) {
    for (let j = 0; j < 4; j++) if (frozen[row[j]]) row[j] = -1;
  }

  if (frozen.filter(Boolean).length >= 7)
    return searchRemainder(start, goal, allowed, old, neighbors);
  return searchOuterLines(start, goal, allowed, neighbors, lines);
}

function searchRemainder(
  start: Board,
  goal: Board,
  allowed: number,
  old: number,
  neighbors: number[][],
) {
  // The small open remainder can be examined literally. Never enqueue a
  // path that has already completed an unintended line.
  const boards = [start],
    paths = [""],
    seen = new Set([start.join()]);
  for (let i = 0; i < boards.length; i++) {
    const board = boards[i],
      blank = board.indexOf(0);
    for (let direction = 0; direction < 4; direction++) {
      const destination = neighbors[blank][direction];
      if (destination < 0) continue;
      const next = board.slice();
      swap(next, blank, destination);
      const route = paths[i] + directions[direction];
      if (lineHintMask(next, goal) !== old) {
        const hint = checkLineHint(start, goal, route, allowed);
        if (hint) return hint;
        continue;
      }
      const key = next.join();
      if (!seen.has(key)) {
        seen.add(key);
        boards.push(next);
        paths.push(route);
      }
    }
  }
  return null;
}

function searchOuterLines(
  start: Board,
  goal: Board,
  allowed: number,
  neighbors: number[][],
  lines: { cells: number[] }[],
) {
  // Only the blank and the four tiles for the chosen line are named. Try
  // several move orders because equivalent projected routes may rearrange
  // the other tiles differently. Every candidate is checked on full labels.
  const frontier = createFrontier();
  for (let order = 0; order < 4; order++) {
    for (const { cells } of lines) {
      const hint = searchOneLine({ start, goal, allowed, neighbors, cells, order, frontier });
      if (hint) return hint;
    }
  }
  return null;
}

type LineSearch = {
  start: Board;
  goal: Board;
  allowed: number;
  neighbors: number[][];
  cells: number[];
  order: number;
  frontier: ReturnType<typeof createFrontier>;
};
function searchOneLine({ start, goal, allowed, neighbors, cells, order, frontier }: LineSearch) {
  const targets = cells.map((p) => goal[p]);
  const root = stateKey(
    start.indexOf(0),
    targets.map((tile) => start.indexOf(tile)),
  );
  const end = patternFor(cells);
  frontier.start(root);
  while (frontier.hasNext()) {
    const current = frontier.take();
    if (tilePattern(current) === end) {
      const hint = checkLineHint(start, goal, frontier.routeTo(current), allowed);
      if (hint) return hint;
      continue;
    }
    const blank = blankOf(current);
    for (let offset = 0; offset < 4; offset++) {
      const direction = (offset + order) % 4;
      const destination = neighbors[blank][direction];
      if (destination < 0) continue;
      const next = slideTrackedTile(current, destination);
      frontier.discover(next, current, direction);
    }
  }
  return null;
}

// Prefer a first edge that leaves a playable perpendicular hint. Only the
// requested line is returned for playback; lookahead never moves the board.
export function solveCornerHint(start: Board, goal: Board, firstLine: number | null) {
  let allowed = cornerHintTargets(goal, firstLine);
  if (firstLine !== null) {
    if (!contains(lineHintMask(start, goal), firstLine)) return null;
    return solveLineHint(start, goal, allowed);
  }
  let fallback = null;
  while (allowed) {
    const hint = solveLineHint(start, goal, allowed);
    if (!hint) break;
    const next = cornerHintTargets(goal, hint.line);
    if (solveLineHint(hint.board, goal, next)) return hint;
    fallback ||= hint;
    allowed = without(allowed, group(hint.line));
  }
  return fallback;
}
