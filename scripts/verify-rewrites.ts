import rewrites from "../data/rewrites.json" with { type: "json" };
import { adjacent, nextCell } from "../src/data-structures/board/moves.ts";

// Label each square by its origin. Equal permutations have identical effects
// regardless of the tile numbers on the actual puzzle.
function permutation(blank: number, path: string) {
  const cells = [..."0123456789abcdef"];
  for (const direction of path) {
    const next = nextCell(blank, direction);
    if (next < 0 || next >= 16 || !adjacent(blank, next)) return null;
    [cells[blank], cells[next]] = [cells[next], cells[blank]];
    blank = next;
  }
  return cells.join("");
}

function rank(path: string) {
  return [...path].map((direction) => "URDL".indexOf(direction)).join("");
}

function verify({ path, replacement }: { path: string; replacement: string }) {
  if (
    replacement.length > path.length ||
    (replacement.length === path.length && rank(replacement) >= rank(path))
  ) {
    throw Error("Replacement must improve length or break a tie: " + path);
  }
  let legalStarts = 0;
  for (let blank = 0; blank < 16; blank++) {
    const expected = permutation(blank, path);
    if (expected === null) continue;
    legalStarts++;
    if (expected !== permutation(blank, replacement))
      throw Error("Invalid replacement for " + path);
  }
  if (!legalStarts) throw Error("Unplayable path: " + path);
  return path;
}

export function redundantPaths() {
  return rewrites.map(verify);
}
