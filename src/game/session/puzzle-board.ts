import { readBoard, parity, orderedGoal } from "../../data-structures/board/position.ts";
import { slide, swap, replay, match } from "../../data-structures/board/board.ts";
import type { Board } from "../../data-structures/types.ts";
import { adjacent, nextCell } from "../../data-structures/board/moves.ts";

// Board rules are independent of React and browser APIs.
export function createPuzzleBoard(
  locked: (cell: number) => boolean = () => false,
  random = Math.random,
) {
  return {
    board: [] as Board,
    goal: [] as Board,
    scramble: [] as Board,
    route: "",
    played: 0,
    mode: "idle",
    message: "",
    routeStart: null as Board | null,
    routeMessage: "",
    solveTime: "",
    resultDismissed: false,
    solved() {
      return this.board.join() === this.goal.join();
    },
    manualLocked(cell: number) {
      return locked(cell);
    },
    adjacent(cell: number) {
      const z = this.board.indexOf(0);
      return adjacent(z, cell);
    },
    move(cell: number) {
      return slide(this.board, cell);
    },
    target(direction: string, blank: number) {
      return nextCell(blank, direction);
    },
    routeIsLegal(route: string) {
      const end = replay(this.board, route);
      return end !== null && match(end, this.goal);
    },
    read: readBoard,
    parity,
    goalAt: orderedGoal,
    shuffle(fixed: Board | null) {
      this.goal = fixed ? fixed.slice() : this.goalAt(Math.floor(random() * 16));
      const blank = this.goal.indexOf(0),
        parity = this.parity(this.goal);
      const slots = Array.from({ length: 16 }, (_, i) => i).filter((i) => i !== blank);
      do {
        this.board = this.goal.slice();
        for (let i = slots.length - 1; i > 0; i--) {
          const a = slots[i],
            b = slots[Math.floor(random() * (i + 1))];
          swap(this.board, a, b);
        }
        // With a fixed blank a single numbered transposition flips parity,
        // pairing each unreachable arrangement with one reachable one.
        if (this.parity(this.board) !== parity) {
          const [a, b] = slots;
          swap(this.board, a, b);
        }
      } while (this.solved());
    },
  };
}
