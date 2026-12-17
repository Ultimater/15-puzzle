import { rowOf, columnOf } from "./coordinates.ts";

/** Letters always describe the blank's motion in a four-column grid. */
const offsets: Record<string, number> = { U: -4, D: 4, L: -1, R: 1 };
export function nextCell(blank: number, direction: string) {
  return blank + (offsets[direction] ?? NaN);
}

export function adjacent(a: number, b: number) {
  return Math.abs(rowOf(a) - rowOf(b)) + Math.abs(columnOf(a) - columnOf(b)) === 1;
}
