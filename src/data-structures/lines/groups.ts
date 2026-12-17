import { contains, include, overlaps, without } from "../compact/sets.ts";
import { rowOf, columnOf } from "../board/coordinates.ts";

// Workers number rows 0..3 and columns 4..7.
export const rows = [0, 1, 2, 3];
export const columns = [4, 5, 6, 7];
export function group(...lines: number[]) {
  return lines.reduce(include, 0);
}

export const outerLines = group(0, 3, 4, 7);
export function linesAt(cell: number) {
  return group(rowOf(cell), 4 + columnOf(cell));
}

export function onLine(lines: number, cell: number) {
  return overlaps(lines, linesAt(cell));
}

export function members(lines: number) {
  return [...rows, ...columns].filter((line) => contains(lines, line));
}

export function targets(goalBlank: number, first: number | null) {
  const parallel = first === null ? 0 : first < 4 ? group(...rows) : group(...columns);
  return without(without(outerLines, parallel), linesAt(goalBlank));
}
