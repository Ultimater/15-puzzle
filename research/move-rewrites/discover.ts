import { cells, labels, moves, destination, exchange, replay } from "../verification/board.ts";

function compare(a: string, b: string) {
  if (a.length !== b.length) return a.length - b.length;
  for (let index = 0; index < a.length; index++) {
    if (a[index] !== b[index]) return moves.indexOf(a[index]) - moves.indexOf(b[index]);
  }
  return 0;
}

// The first path to a permutation wins because the queue visits shorter
// paths first and breaks ties in clockwise order.
function explore(start: number, candidates: Map<string, string>) {
  const seen = new Map([[labels, ""]]);
  const queue = [{ board: labels, blank: start, path: "", previous: -1 }];
  for (const { board, blank, path, previous } of queue) {
    if (path.length === 10) continue;
    for (const direction of moves) {
      const next = destination(blank, direction);
      if (next < 0 || next === previous) continue;
      const result = exchange(board, blank, next);
      const proposed = path + direction;
      const winner = seen.get(result);
      if (winner === undefined) {
        seen.set(result, proposed);
        queue.push({ board: result, blank: next, path: proposed, previous: blank });
        continue;
      }
      const prior = candidates.get(proposed);
      if (prior === undefined || compare(winner, prior) < 0) candidates.set(proposed, winner);
    }
  }
}

// A shortcut valid in one corner may cross the edge elsewhere.
function placements(path: string, replacement: string) {
  let count = 0;
  for (const blank of cells) {
    const result = replay(labels, path, blank);
    if (result === null) continue;
    if (result !== replay(labels, replacement, blank)) return 0;
    count++;
  }
  return count;
}

export function discover() {
  const candidates = new Map<string, string>();
  for (const start of cells) explore(start, candidates);
  const rules: { path: string; replacement: string }[] = [];
  let embeddings = 0;
  for (const path of [...candidates.keys()].sort(compare)) {
    if (rules.some((rule) => path.includes(rule.path))) continue;
    const replacement = candidates.get(path)!;
    if (compare(path, replacement) <= 0) continue;
    const count = placements(path, replacement);
    if (count === 0) continue;
    rules.push({ path, replacement });
    embeddings += count;
  }
  return { rules, embeddings };
}
