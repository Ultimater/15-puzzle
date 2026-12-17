import type { Slide, Solution } from "../../data-structures/types.ts";
import type { createPuzzleBoard } from "./puzzle-board.ts";
import type { createPreferences } from "./preferences.ts";
import type { createScreen } from "../playback/effects.ts";
import type { GameServices, Job } from "../ports.ts";

export type { Sound } from "../ports.ts";

export type Model = ReturnType<typeof createPuzzleBoard>;

export type Screen = ReturnType<typeof createScreen>;
export type Settings = ReturnType<typeof createPreferences>;
export type Preference =
  | "syncUrl"
  | "compactLinks"
  | "autoPlay"
  | "lockLines"
  | "coordinates"
  | "sound"
  | "random";

export interface HintPlan {
  firstLine: number | null;
  third: boolean;
  required: number;
  allowed: number;
}

// These are the shared controls used by the search, hint and playback methods.
export interface Game extends Pick<GameServices, "runJob"> {
  run: number;
  job: Job | null;
  timer: number | undefined;
  autoPlaying: boolean;
  hintNext: (() => void) | null;
  stopSearch(): void;
  reset(keepEffects?: boolean): void;
  fail(message: string): void;
  show(slide: Slide | false): void;
  hintDisabled(): boolean;
  hintPlan(completed: number): HintPlan | null;
  playable(result: Solution): boolean;
  finish(result: Solution, elapsed: number): void;
  play(): void;
  playNext(): void;
  playbackDelay(): number;
  schedule(delay?: number): void;
  hold(): void;
  seek(index: number, autoplay: boolean): void;
}
