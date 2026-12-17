import type { State, Controls, Session } from "../game/session/puzzle-controller.ts";
import { SourceLink } from "./SourceLink.tsx";
import { Workspace } from "./tabs/Workspace.tsx";
import { useEffect, useSyncExternalStore } from "react";
import { Board } from "./play/Board.tsx";
import { Settings } from "./settings/Settings.tsx";
import type { Sharing } from "../game/ports.ts";

function GameActions({ state, actions }: Controls) {
  return (
    <div className="actions">
      <button
        id="new-puzzle"
        type="button"
        aria-label="New Puzzle"
        onClick={() => actions.newPuzzle(false)}
      >
        <span className="full-label">New Puzzle</span>
        <span className="compact-label" aria-hidden="true">
          New
        </span>
      </button>
      <button id="reset-puzzle" type="button" aria-label="Reset Puzzle" onClick={actions.reset}>
        Reset
      </button>
      <button id="solve" type="button" onClick={actions.solve}>
        Solve
      </button>
      <button
        id="new-and-solve"
        type="button"
        aria-label="New Puzzle & Solve"
        onClick={() => actions.newPuzzle(true)}
      >
        New &amp; solve
      </button>
      <button
        id="line-hint"
        type="button"
        aria-label="One-line hint"
        title="Complete one more line based on the current board"
        disabled={state.hintDisabled}
        onClick={actions.hint}
      >
        <span className="full-label">One-line hint</span>
        <span className="compact-label" aria-hidden="true">
          Hint
        </span>
      </button>
    </div>
  );
}

function SolveResult({ state, onPlayback }: { state: State; onPlayback: () => void }) {
  return (
    <div className="result">
      <div className="result-head">
        <div>
          <p
            id="status"
            role="status"
            aria-live="polite"
            className={state.solved ? "solved" : undefined}
          >
            {state.message}
          </p>
          <p id="solve-time" hidden={!state.hasRoute}>
            {state.solveTime}
          </p>
          <a
            id="play-solution-link"
            href="#puzzle"
            hidden={!state.hasRoute}
            onClick={(event) => {
              event.preventDefault();
              onPlayback();
            }}
          >
            {state.mode === "playing" ? "Pause" : "Play solution"}
          </a>
        </div>
      </div>
    </div>
  );
}

export function PuzzleApp({ session, sharing }: { session: Session; sharing: Sharing }) {
  const state = useSyncExternalStore(session.subscribe, session.getSnapshot);
  const { actions } = session;
  useEffect(session.connect, [session]);

  return (
    <>
      <main aria-label="15-puzzle">
        <h1>15 Puzzle</h1>
        <Workspace sharing={sharing} state={state} actions={actions}>
          <div className="puzzle-controls">
            <div className="boards">
              <Board kind="puzzle" state={state} onSelect={actions.move} />
              <Board kind="goal" state={state} onSelect={actions.selectGoal} />
            </div>
            <GameActions state={state} actions={actions} />
          </div>
          <SolveResult state={state} onPlayback={actions.playOrPause} />
        </Workspace>
        <SourceLink />
      </main>
      <Settings state={state} actions={actions} />
      <div
        id="win-confetti"
        className="confetti"
        aria-hidden="true"
        hidden={state.confetti.length === 0}
      >
        {state.confetti.map((style, index) => (
          <span key={index} style={style} />
        ))}
      </div>
    </>
  );
}
