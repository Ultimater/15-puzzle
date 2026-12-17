/** Sixteen cells in row order. The blank is zero. */
export type Board = number[];
export type Position = { board: Board; goal: Board };
export type Slide = { from: number; to: number; fast?: boolean };
export type Solution = {
  route: string;
  moves: number;
  lower: number;
  exact: true;
  expanded: number;
};
export type Hint = { route: string; line: number; board: Board };
export type WorkerReply = { result?: Solution | Hint | null; error?: string };
