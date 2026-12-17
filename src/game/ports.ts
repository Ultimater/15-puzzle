import type { Position, WorkerReply } from "../data-structures/types.ts";

export interface Sound {
  open(): void;
  mute(): void;
  play(cue: "slide" | "shuffle", gesture: boolean): void;
  moved(solved: boolean, lines: number, fast?: boolean, gesture?: boolean): void;
}

export interface Clock {
  now(): number;
  after(callback: () => void, delay: number): number;
  cancel(timer: number | undefined): void;
}

export interface Sharing {
  link(position: Position, compact: boolean): string;
  copy(url: string): Promise<void>;
  share?: (url: string) => Promise<void>;
  qr(url: string): Promise<string>;
}

export interface GameServices {
  clock: Clock;
  random(): number;
  reducedMotion(): boolean;
  storage: Pick<Storage, "getItem" | "setItem">;
  createSound(enabled: () => boolean): Sound;
  runJob(
    kind: "hint" | "solve",
    input: {
      start: number[];
      goal: number[];
      firstLine?: number | null;
      third?: boolean;
      required?: number;
    },
    deliver: (reply: WorkerReply) => void,
  ): Job;
  readPosition(): Position | null;
  syncHash(position: Position, enabled: boolean, compact?: boolean): void;
  listen(onHashChange: () => void, onPageHide: () => void): () => void;
}

export interface Job {
  cancel(): void;
}
