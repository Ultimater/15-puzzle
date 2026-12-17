import { onLine } from "../../data-structures/lines/groups.ts";
import { without } from "../../data-structures/compact/sets.ts";
import type { Position, Slide } from "../../data-structures/types.ts";
import type { Preference } from "./contracts.ts";
import { createPuzzleBoard } from "./puzzle-board.ts";
import type { GameServices, Job } from "../ports.ts";
import { createSearch } from "../jobs/search.ts";
import { createHints } from "../jobs/hints.ts";
import { createPlayback } from "../playback/playback.ts";
import { createPreferences } from "./preferences.ts";
import { createScreen } from "../playback/effects.ts";

export const coordinates = "abcdefghijklmnop";
export const playbackSpeeds: [number, string][] = [
  [20, "Fastest"],
  [120, "Fast"],
  [300, "Normal"],
  [600, "Slow"],
  [1200, "Very slow"],
];

// One owner for game state and asynchronous jobs. React only receives render snapshots.
// Worker creation is injectable so tests can exercise completion and cancellation deterministically.
export function createPuzzleController(services: GameServices) {
  const { runJob, clock, syncHash } = services;
  const listeners = new Set<() => void>();
  let snapshot: ReturnType<typeof renderState>;
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const getSnapshot = () => snapshot;
  const model = createPuzzleBoard(
    (cell: number) => settings.lockLines && onLine(screen.lines, cell),
    services.random,
  );

  const settings = createPreferences(model, services.storage);
  const screen = createScreen(model, publish, services);
  let initialized = false;
  // Short synthesized cues: no assets or audio work before an interaction.
  const sound = services.createSound(() => settings.sound);

  function renderState() {
    const hasRoute = Boolean(model.route) && !model.resultDismissed;
    return {
      board: model.board.slice(),
      original: model.scramble.slice(),
      goal: model.goal.slice(),
      mode: model.mode,
      solved: model.solved(),
      message: model.message,
      solveTime: model.solveTime,
      hasRoute,
      undo: controller.previousRouteCell(),
      hintDisabled: controller.hintDisabled(),
      lines: screen.lines,
      open: screen.open,
      speed: screen.speed,
      slide: screen.slide,
      win: screen.win,
      confetti: screen.confetti,
      settings: {
        syncUrl: settings.syncUrl,
        compactLinks: settings.compactLinks,
        autoPlay: settings.autoPlay,
        lockLines: settings.lockLines,
        coordinates: settings.coordinates,
        sound: settings.sound,
        random: settings.random,
        nextBlank: (settings.fixed || model.goal).indexOf(0),
      },
    };
  }
  function publish() {
    snapshot = renderState();
    if (initialized && settings.syncUrl) syncHash(model, true, settings.compactLinks);
    listeners.forEach((listener) => listener());
  }

  const controller = {
    run: 0,
    job: null as Job | null,
    timer: undefined as number | undefined,
    autoPlaying: false,
    hintNext: null as (() => void) | null,
    stopSearch() {
      this.job?.cancel();
      this.job = null;
    },
    reset(keepEffects = false) {
      this.run++;
      this.stopSearch();
      clock.cancel(this.timer);
      this.timer = undefined;
      this.hintNext = null;
      this.autoPlaying = false;
      model.route = model.message = model.routeMessage = model.solveTime = "";
      model.routeStart = null;
      model.resultDismissed = false;
      model.mode = "idle";
      model.played = 0;
      screen.clearCelebration();
      if (!keepEffects) screen.slide = null;
    },
    show(slide: Slide | false) {
      if (model.solved()) {
        model.mode = "solved";
        model.message = "Solved!";
      }
      const previous = screen.lines;
      screen.draw(slide || null, model.solved() && slide ? slide.to : undefined);
      if (slide)
        sound.moved(
          model.solved(),
          without(screen.lines, previous),
          slide.fast && model.mode === "hint-playing",
          true,
        );
    },
    shuffle() {
      this.reset();

      screen.lines = 0;
      model.shuffle(settings.random ? null : settings.fixed);
      model.scramble = model.board.slice();
      this.show(false);
    },
    restoreScramble() {
      if (!model.scramble) return;
      this.reset();

      screen.lines = 0;
      model.board = model.scramble.slice();
      model.message = "Puzzle reset.";
      this.show(false);
    },
    dealNew(solve: boolean) {
      this.shuffle();
      if (solve) this.start();
    },
    previousRouteCell() {
      if (!model.route || !model.played) return -1;
      const inverse: Record<string, string> = { U: "D", D: "U", L: "R", R: "L" };
      return model.target(inverse[model.route[model.played - 1]], model.board.indexOf(0));
    },
    manual(cell: number) {
      if (model.mode === "playing" || model.mode === "hint-playing" || !model.adjacent(cell))
        return;
      // Going back one existing playback step is an undo, not a new move.
      // The solver and direct playback never consult manualLocked.
      if (model.manualLocked(cell) && cell !== this.previousRouteCell()) return;
      if (model.route) {
        const p = model.played,
          blank = model.board.indexOf(0);
        const next = p < model.route.length && model.target(model.route[p], blank) === cell;
        const prev = this.previousRouteCell() === cell;
        if (next || prev) {
          this.seek(p + (next ? 1 : -1), false);
          return;
        }
      }
      const to = model.board.indexOf(0);
      this.reset(true);
      model.move(cell);
      this.show({ from: cell, to });
    },
    applyPosition({ board, goal }: Position) {
      this.reset();
      screen.lines = 0;
      model.board = board.slice();
      model.goal = goal.slice();
      model.scramble = board.slice();
      this.show(false);
    },
    load() {
      try {
        const position = services.readPosition();
        if (!position) return;
        this.applyPosition(position);
      } catch (error) {
        this.fail(error instanceof Error ? error.message : String(error));
      }
    },
    fail(message: string) {
      this.reset();
      model.message = message;
      screen.draw();
    },
    ...createSearch(model, screen, sound, clock),
    ...createHints(model, screen, sound),
    runJob,
    ...createPlayback(model, screen, sound, settings, clock),
    chooseGoal(cell: number) {
      if (!Number.isInteger(cell) || cell < 0 || cell > 15) return;
      settings.fixed = model.goal[cell] === 0 ? model.goal.slice() : model.goalAt(cell);
      settings.random = false;
      settings.save();
      screen.setSettingsOpen(true);
    },
    hintDisabled() {
      return (
        model.solved() ||
        ["playing", "searching", "hint-searching", "hint-playing"].includes(model.mode) ||
        !this.hintPlan(screen.lines)
      );
    },
    setPreference(name: Preference, enabled: boolean) {
      if (
        ![
          "syncUrl",
          "compactLinks",
          "autoPlay",
          "lockLines",
          "coordinates",
          "sound",
          "random",
        ].includes(name)
      )
        return;
      settings[name] = enabled;
      if (name === "syncUrl" && !enabled) syncHash(model, false);
      if (name === "random" && !enabled) settings.fixed = model.goal.slice();
      settings.save();
      if (name === "autoPlay" && !enabled && this.autoPlaying) {
        this.hold();
        return;
      }
      if (name === "sound") {
        sound.mute();
        if (enabled) sound.play("slide", true);
      }
      screen.draw();
    },
    setSpeed(speed: number) {
      if (!playbackSpeeds.some(([value]) => value === speed)) return;
      screen.speed = speed;
      this.schedule();
      publish();
    },
    toggleSettings() {
      screen.setSettingsOpen(!screen.open);
    },
    newPuzzle(solve: boolean) {
      sound.play("shuffle", true);
      this.dealNew(solve);
    },
  };

  settings.read();
  controller.shuffle();
  controller.load();
  initialized = true;
  if (settings.syncUrl) syncHash(model, true, settings.compactLinks);

  function connect() {
    const onHashChange = () => controller.load();
    const onPageHide = () => {
      if (
        model.mode === "searching" ||
        model.mode === "playing" ||
        model.mode.startsWith("hint-")
      ) {
        controller.reset();
        screen.draw();
      }
    };
    const unsubscribe = services.listen(onHashChange, onPageHide);
    return () => {
      unsubscribe();
      controller.reset();
    };
  }

  return {
    subscribe,
    getSnapshot,
    connect,
    actions: {
      edit() {
        if (["playing", "searching", "hint-playing", "hint-searching"].includes(model.mode)) {
          controller.reset();
          screen.draw();
        }
      },
      applyPosition: (position: Position) => controller.applyPosition(position),
      move: (cell: number) => controller.manual(cell),
      newPuzzle: (solve: boolean) => controller.newPuzzle(solve),
      reset: () => controller.restoreScramble(),
      solve: () => controller.start(),
      hint: () => controller.startHint(),
      playOrPause: () => controller.restartOrPause(),
      selectGoal: (cell: number) => controller.chooseGoal(cell),
      toggleSettings: () => controller.toggleSettings(),
      setPreference: (name: Preference, enabled: boolean) =>
        controller.setPreference(name, enabled),
      setSpeed: (speed: number) => controller.setSpeed(speed),
    },
  };
}

export type Session = ReturnType<typeof createPuzzleController>;
export type State = ReturnType<Session["getSnapshot"]>;
export type Controls = { state: State; actions: Session["actions"] };
