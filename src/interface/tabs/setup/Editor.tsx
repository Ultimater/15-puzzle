import { useState } from "react";
import { parseTiles, swapTiles, orderedGoal } from "../../../data-structures/board/position.ts";

export type Draft = { start: string; original: string; blank: number };

function StartEditor({
  text,
  change,
  reset,
}: {
  text: string;
  change: (value: string) => void;
  reset: () => void;
}) {
  const [selected, select] = useState<number | null>(null);
  let tiles: number[];
  try {
    tiles = parseTiles(text);
  } catch {
    tiles = [];
  }

  function pick(index: number) {
    if (selected === null) return select(index);
    change(swapTiles(tiles, selected, index).join());
    select(null);
  }

  return (
    <section>
      <h2>Start</h2>
      <div className="board editable" aria-label="Start">
        {tiles.length ? (
          tiles.map((tile, index) => (
            <button
              key={index}
              type="button"
              className={tile ? "tile" : "tile blank"}
              aria-pressed={selected === index}
              aria-label={"Start, square " + (index + 1) + ", " + (tile || "blank")}
              onClick={() => pick(index)}
            >
              {tile || ""}
            </button>
          ))
        ) : (
          <span>Enter each number from 0 to 15 once.</span>
        )}
      </div>
      <textarea
        aria-label="Start numbers"
        rows={2}
        value={text}
        spellCheck={false}
        onChange={(event) => {
          select(null);
          change(event.target.value);
        }}
      />
      <button
        className="text-button"
        onClick={() => {
          select(null);
          reset();
        }}
      >
        Use current position
      </button>
    </section>
  );
}

function GoalEditor({ blank, change }: { blank: number; change: (index: number) => void }) {
  return (
    <section>
      <h2>Goal</h2>
      <div className="board editable goal-picker" aria-label="Goal">
        {orderedGoal(blank).map((tile, index) => (
          <button
            key={index}
            type="button"
            className={tile ? "tile" : "tile blank"}
            aria-label={
              "Place blank in row " + (Math.floor(index / 4) + 1) + ", column " + ((index % 4) + 1)
            }
            aria-current={index === blank ? "true" : undefined}
            onClick={() => change(index)}
          >
            {tile || ""}
          </button>
        ))}
      </div>
      <div className="goal-instructions">Select the blank square. Tiles stay in order.</div>
      <button className="text-button" onClick={() => change(15)}>
        Use standard goal
      </button>
    </section>
  );
}

export function Editor({
  draft,
  update,
  error,
  cancel,
}: {
  draft: Draft;
  update: (draft: Draft) => void;
  error: string;
  cancel: () => void;
}) {
  const change =
    <K extends keyof Draft>(field: K) =>
    (value: Draft[K]) =>
      update({ ...draft, [field]: value });
  return (
    <>
      <div className="boards">
        <StartEditor
          text={draft.start}
          change={change("start")}
          reset={() => change("start")(draft.original)}
        />
        <GoalEditor blank={draft.blank} change={change("blank")} />
      </div>
      <p className="guidance">On Start, swap two squares or paste numbers. Use 0 for the blank.</p>
      <p role="status" className={error ? "invalid" : "valid"}>
        {error || "Ready to play"}
      </p>
      <button className="text-button" onClick={cancel}>
        Discard edits
      </button>
    </>
  );
}
