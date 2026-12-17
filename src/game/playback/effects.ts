import { without } from "../../data-structures/compact/sets.ts";
import type { Model } from "../session/contracts.ts";
import type { Slide } from "../../data-structures/types.ts";
import { safeCompletedLines } from "../../puzzle/hints/lines/lines.ts";
import type { GameServices } from "../ports.ts";

export function createScreen(
  model: Model,
  publish: () => void,
  { clock, random, reducedMotion }: Pick<GameServices, "clock" | "random" | "reducedMotion">,
) {
  let effectId = 0;
  return {
    lines: 0,
    open: false,
    speed: 20,
    slide: null as (Slide & { id: number; newLines: number }) | null,
    win: null as { origin: number; previous: number; animate: boolean } | null,
    confetti: [] as React.CSSProperties[],
    winTimer: undefined as number | undefined,
    confettiTimer: undefined as number | undefined,
    setSettingsOpen(open: boolean) {
      this.open = open;
      publish();
    },
    clearCelebration() {
      clock.cancel(this.winTimer);
      clock.cancel(this.confettiTimer);
      this.winTimer = this.confettiTimer = undefined;
      this.win = null;
      this.confetti = [];
    },
    draw(slide: Slide | null = null, celebrateAt?: number) {
      const solved = model.solved();
      if (!solved && (this.win || this.confetti.length)) this.clearCelebration();
      const previous = this.lines;
      this.lines = safeCompletedLines(model.board, model.goal, previous);
      const reduced = reducedMotion();
      if (slide && !reduced) {
        this.slide = {
          ...slide,
          id: ++effectId,
          newLines: solved ? 0 : without(this.lines, previous),
        };
      }
      if (solved && celebrateAt !== undefined) {
        this.clearCelebration();
        this.win = { origin: celebrateAt, previous, animate: !reduced };
        this.winTimer = clock.after(() => {
          this.win = null;
          this.winTimer = undefined;
          publish();
        }, 1050);
        if (!reduced) {
          const colors = ["#2563eb", "#7c3aed", "#ec4899", "#f59e0b", "#10b981", "#06b6d4"];
          this.confetti = Array.from({ length: 60 }, (_, i) => ({
            left: random() * 100 + "%",
            backgroundColor: colors[i % colors.length],
            animationDelay: random() * 150 + "ms",
            "--drift": random() * 240 - 120 + "px",
            "--spin": random() * 1080 - 540 + "deg",
          }));
          this.confettiTimer = clock.after(() => {
            this.confetti = [];
            this.confettiTimer = undefined;
            publish();
          }, 2000);
        }
      }
      publish();
    },
  };
}
