import { onLine } from "../../data-structures/lines/groups.ts";
import { contains } from "../../data-structures/compact/sets.ts";
import type { State } from "../../game/session/puzzle-controller.ts";
import { coordinates } from "../../game/session/puzzle-controller.ts";
import { rowOf as row, columnOf as col } from "../../data-structures/board/coordinates.ts";

type BoardProps = { state: State; onSelect: (index: number) => void };
type TileStyle = React.CSSProperties & Record<`--${string}`, string | number>;

function distance(a: number, b: number) {
  return Math.abs(row(a) - row(b)) + Math.abs(col(a) - col(b));
}

function Tile({
  index,
  value,
  puzzle,
  state,
  onSelect,
}: BoardProps & { index: number; value: number; puzzle: boolean }) {
  const { settings, lines, solved, win, mode, open, undo } = state;
  const locked =
    puzzle && value !== 0 && settings.lockLines && onLine(lines, index) && index !== undo;
  const move = puzzle && state.slide?.to === index ? state.slide : null;
  const style: TileStyle = {};
  const classes = ["tile"];
  if (value === 0) classes.push("blank");
  if (puzzle && value && !solved && onLine(lines, index)) classes.push("line-complete");
  if (locked && !solved) classes.push("line-locked");
  if (!puzzle && open && !settings.random && settings.nextBlank === index)
    classes.push("next-blank");
  if (move && value) {
    classes.push("arriving");
    style["--dx"] = col(move.from) - col(move.to);
    style["--dy"] = row(move.from) - row(move.to);
    style["--slide-time"] = move.fast ? "68ms" : "150ms";
  }
  if (win?.animate && value) {
    classes.push("wave");
    style["--wave-delay"] = distance(index, win.origin) * 58 + "ms";
    style["--before-wave"] = puzzle && onLine(win.previous, index) ? "#d8e7f5" : "#e5e7eb";
  }
  const square =
    (settings.coordinates ? "square " + coordinates[index] + ", " : "") +
    "row " +
    (row(index) + 1) +
    ", column " +
    (col(index) + 1);
  const label = puzzle
    ? (value ? "Tile " + value : "Empty square") +
      ", " +
      square +
      (locked && !solved ? ", locked" : "")
    : "Set next goal’s empty square to " +
      square +
      " (currently " +
      (value ? "tile " + value : "empty") +
      ")";
  return (
    <button
      type="button"
      className={classes.join(" ")}
      style={style}
      aria-label={label}
      disabled={
        puzzle &&
        (!value ||
          distance(index, state.board.indexOf(0)) !== 1 ||
          locked ||
          mode === "playing" ||
          mode === "hint-playing")
      }
      onClick={() => onSelect(index)}
    >
      {value || ""}
    </button>
  );
}

// Share the CSS grid sizing with the board instead of reading DOM geometry.
function effectBox(a: number, b: number) {
  return {
    gridColumn: Math.min(col(a), col(b)) + 1 + " / " + (Math.max(col(a), col(b)) + 2),
    gridRow: Math.min(row(a), row(b)) + 1 + " / " + (Math.max(row(a), row(b)) + 2),
  };
}

function MoveEffects({ move }: { move: State["slide"] }) {
  if (!move) return null;
  const dx = col(move.from) - col(move.to),
    dy = row(move.from) - row(move.to);
  return (
    <>
      <span
        className="tile-trail"
        style={
          {
            ...effectBox(move.from, move.to),
            "--trail-angle": (dx > 0 ? 270 : dx < 0 ? 90 : dy > 0 ? 0 : 180) + "deg",
          } as TileStyle
        }
      />
      {Array.from({ length: 8 }, (_, line) => {
        if (!contains(move.newLines, line)) return null;
        const vertical = line >= 4,
          start = vertical ? line - 4 : line * 4;
        return (
          <span
            key={line}
            className={"line-flash" + (vertical ? " vertical" : "")}
            style={effectBox(start, start + (vertical ? 12 : 3))}
          />
        );
      })}
    </>
  );
}

export function Board({ state, kind, onSelect }: BoardProps & { kind: "goal" | "puzzle" }) {
  const puzzle = kind === "puzzle";
  const tiles = puzzle ? state.board : state.goal;
  const title = puzzle ? "Puzzle" : "Goal";
  return (
    <section>
      <h2>{title}</h2>
      <div className="board-frame">
        <div
          id={kind}
          className={"board" + (state.solved ? " is-solved" : "")}
          role="group"
          aria-label={title + " board"}
          aria-describedby={puzzle ? undefined : "goal-hint"}
        >
          {tiles.map((value, index) => (
            <Tile key={index} {...{ value, index, state, puzzle, onSelect }} />
          ))}
        </div>
        <div
          id={kind + "-coordinates"}
          className="coordinate-grid"
          aria-hidden="true"
          hidden={!state.settings.coordinates}
        >
          {tiles.map((tile, index) => (
            <span key={index} className={tile === 0 ? "on-blank" : undefined}>
              {coordinates[index]}
            </span>
          ))}
        </div>
        {puzzle && (
          <>
            <div id="puzzle-effects" className="effects" aria-hidden="true">
              <MoveEffects key={state.slide?.id ?? 0} move={state.slide} />
            </div>
            <div
              id="solved-overlay"
              className="solved-overlay"
              aria-hidden="true"
              hidden={!state.win}
            >
              <b>Solved!</b>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
