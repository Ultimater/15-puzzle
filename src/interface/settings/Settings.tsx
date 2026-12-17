import type { Controls } from "../../game/session/puzzle-controller.ts";
import { coordinates, playbackSpeeds } from "../../game/session/puzzle-controller.ts";

const preferences = [
  ["syncUrl", "sync-url", "Keep position in URL", "sync-help"],
  ["compactLinks", "compact-links", "Use shorter links", "compact-help"],
  ["lockLines", "settings-lock-lines", "Lock completed lines", "line-lock-help"],
  ["autoPlay", "settings-auto-play", "Auto-play solution"],
  ["coordinates", "show-coordinates", "Show coordinate letters"],
  ["sound", "sound-effects", "Sound effects"],
  ["random", "randomize-goal", "Randomize goal"],
] as const;

function Gear() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m10 3-.5 2.4-2 .9-2.2-1.1-2 3.5 1.8 1.6v2.4L3.3 14.3l2 3.5 2.2-1.1 2 .9L10 20h4l.5-2.4 2-.9 2.2 1.1 2-3.5-1.8-1.6v-2.4l1.8-1.6-2-3.5-2.2 1.1-2-.9L14 3z" />
      <circle cx="12" cy="11.5" r="3" />
    </svg>
  );
}

export function Settings({ state, actions }: Controls) {
  const { settings, open, speed } = state;
  return (
    <aside className="settings-sidebar" aria-label="Puzzle settings">
      <div className="settings-header">
        <button
          id="settings-toggle"
          type="button"
          aria-expanded={open}
          aria-controls="puzzle-settings"
          onClick={actions.toggleSettings}
        >
          <Gear /> Settings
        </button>
      </div>
      <div id="puzzle-settings" hidden={!open}>
        <div className="settings-options">
          {preferences.map(([name, id, label, help]) => (
            <Preference
              key={id}
              {...{ id, label, help }}
              checked={settings[name]}
              onChange={(value) => actions.setPreference(name, value)}
            />
          ))}
        </div>
        <label className="goal-choice">
          Playback speed
          <select
            id="playback-speed"
            value={speed}
            onChange={(event) => actions.setSpeed(Number(event.target.value))}
          >
            {playbackSpeeds.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="goal-choice">
          Next goal’s empty square
          <select
            id="goal-square"
            value={settings.nextBlank}
            onChange={(event) => actions.selectGoal(Number(event.target.value))}
          >
            {Array.from(coordinates, (letter, index) => (
              <option key={letter} value={index}>
                {letter}
              </option>
            ))}
          </select>
        </label>
        <p id="goal-hint" aria-live="polite">
          {settings.random
            ? "Pick a square here or on the Goal board to fix the next goal."
            : "Next puzzle: empty square " + coordinates[settings.nextBlank] + "."}
        </p>
      </div>
    </aside>
  );
}

const descriptions = {
  "sync-help":
    "Update the address bar after each move so refreshing restores your position. You can copy a link even when this is off.",
  "compact-help":
    "Shorten shared links and QR code URLs. This also applies to the address bar when position updates are on.",
  "line-lock-help": "Manual play only. Solve can move locked tiles.",
};

function Preference({
  id,
  label,
  help,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  help?: keyof typeof descriptions;
  checked: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <>
      <label className="playback-option">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={help}
          onChange={(event) => onChange(event.target.checked)}
        />{" "}
        {label}
      </label>
      {help && <p id={help}>{descriptions[help]}</p>}
    </>
  );
}
