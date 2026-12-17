import { singleton } from "./sets.ts";

// One bit per square, in reading order. A step right advances one bit,
// a step down advances four. Horizontal edges never cross row boundaries.
// For a reverse step, check the edge at the destination instead.
export function reachableCells(blank: number, horizontal: number, vertical: number) {
  let visited = singleton(blank);
  while (true) {
    const right = (visited & horizontal) << 1;
    const left = (visited >>> 1) & horizontal;
    const down = (visited & vertical) << 4;
    const up = (visited >>> 4) & vertical;
    const expanded = visited | right | left | down | up;
    if (expanded === visited) return visited;
    visited = expanded;
  }
}
