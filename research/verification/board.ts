// Independent string model. A symbol names a tile and its index names a square.
export const moves = "URDL";
export const cells = Array.from({ length: 16 }, (_, index) => index);
export const labels = "0123456789abcdef";

export function orderedGoal(blank: number) {
  return labels.slice(1, blank + 1) + "0" + labels.slice(blank + 1);
}

export function destination(blank: number, direction: string) {
  switch (direction) {
    case "U":
      return blank >= 4 ? blank - 4 : -1;
    case "D":
      return blank < 12 ? blank + 4 : -1;
    case "R":
      return blank % 4 !== 3 ? blank + 1 : -1;
    case "L":
      return blank % 4 !== 0 ? blank - 1 : -1;
    default:
      throw Error("Unknown slide " + direction);
  }
}

export function exchange(board: string, first: number, second: number) {
  const tiles = [...board];
  [tiles[first], tiles[second]] = [tiles[second], tiles[first]];
  return tiles.join("");
}

export function replay(board: string, path: string, blank = board.indexOf("0")) {
  for (const direction of path) {
    const next = destination(blank, direction);
    if (next < 0) return null;
    board = exchange(board, blank, next);
    blank = next;
  }
  return board;
}
