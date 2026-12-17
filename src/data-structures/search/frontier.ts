import { possibleKeys } from "./tracked.ts";

export const directions = "UDLR";

// The queue contains only distinct positions for five pieces. A parent
// entry stores one of four moves alongside the predecessor's key.
export function createFrontier() {
  const queue = new Uint32Array(16 * 15 * 14 * 13 * 12);
  const parent = new Int32Array(possibleKeys);
  const unseen = 0;
  const root = 1;
  const firstLink = 2;
  let head = 0;
  let tail = 0;

  function start(key: number) {
    parent.fill(unseen);
    parent[key] = root;
    head = 0;
    tail = 1;
    queue[0] = key;
  }

  function discover(key: number, from: number, direction: number) {
    if (parent[key] !== unseen) return;
    parent[key] = firstLink + from * directions.length + direction;
    queue[tail++] = key;
  }

  function routeTo(key: number) {
    let route = "";
    while (parent[key] !== root) {
      const link = parent[key] - firstLink;
      route = directions[link % directions.length] + route;
      key = Math.floor(link / directions.length);
    }
    return route;
  }

  return { start, discover, routeTo, hasNext: () => head < tail, take: () => queue[head++] };
}
