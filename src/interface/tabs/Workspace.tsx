import type { Position } from "../../data-structures/types.ts";
import type { Controls } from "../../game/session/puzzle-controller.ts";
import type { Draft } from "./setup/Editor.tsx";
import type { SharedPosition } from "./share/Share.tsx";
import { useState } from "react";
import { Editor } from "./setup/Editor.tsx";
import { Share } from "./share/Share.tsx";
import { orderedGoal, validatePosition } from "../../data-structures/board/position.ts";
import "./workspace.css";
import type { Sharing } from "../../game/ports.ts";

export function Workspace({
  state,
  actions,
  children,
  sharing,
}: Controls & { sharing: Sharing; children: React.ReactNode }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  // Capture immutable render snapshots only when Share opens. Playback can continue.
  const [shared, setShared] = useState<SharedPosition | null>(null);
  let position: Position = state;
  let error = "";
  if (draft) {
    try {
      position = validatePosition(draft.start, orderedGoal(draft.blank).join());
    } catch (problem) {
      error = problem instanceof Error ? problem.message : String(problem);
    }
  }

  function share() {
    if (!shared && !error) {
      setShared({
        board: position.board,
        goal: position.goal,
        original: draft ? null : state.original,
      });
    }
  }

  function edit() {
    setShared(null);
    if (draft) return;
    actions.edit();
    setDraft({
      start: state.board.join(),
      original: state.board.join(),
      blank: state.goal.indexOf(0),
    });
  }

  function play() {
    setShared(null);
    if (!draft || error) return;
    if (
      position.board.join() !== state.board.join() ||
      position.goal.join() !== state.goal.join()
    ) {
      actions.applyPosition(position);
    }
    setDraft(null);
  }

  return (
    <>
      <nav className="views" aria-label="Puzzle mode">
        <button id="play-tab" aria-pressed={!draft && !shared} onClick={play} disabled={!!error}>
          Play
        </button>
        <button id="setup-tab" aria-pressed={!!draft && !shared} onClick={edit}>
          Set up position
        </button>
        <button id="share-tab" aria-pressed={!!shared} disabled={!!error} onClick={share}>
          Share
        </button>
      </nav>
      {shared ? (
        <Share
          sharing={sharing}
          snapshot={shared}
          compact={state.settings.compactLinks}
          setCompact={(value) => actions.setPreference("compactLinks", value)}
        />
      ) : draft ? (
        <div className="puzzle-controls editor">
          <Editor draft={draft} update={setDraft} error={error} cancel={() => setDraft(null)} />
          <button className="apply" disabled={!!error} onClick={play}>
            Play position
          </button>
        </div>
      ) : (
        children
      )}
    </>
  );
}
