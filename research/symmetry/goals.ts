import { cells, orderedGoal } from "../verification/board.ts";

// Rotate the whole board and optionally mirror it. Renumber the tiles
// using the transformed goal so every output goal stays in ascending order.
function rotate(cell: number) {
  return (cell % 4) * 4 + 3 - Math.floor(cell / 4);
}
function mirror(cell: number) {
  return cell + 3 - 2 * (cell % 4);
}

export function* goalVariants(start: string, blank: number) {
  const goal = orderedGoal(blank);
  let rotation = cells;
  for (let turn = 0; turn < 4; turn++) {
    for (const map of [rotation, rotation.map(mirror)]) {
      const target = orderedGoal(map[blank]);
      const board: string[] = [];
      for (const cell of cells) {
        const home = goal.indexOf(start[cell]);
        board[map[cell]] = target[map[home]];
      }
      yield { goal: target, board: board.join("") };
    }
    rotation = rotation.map(rotate);
  }
}
