import { without } from "../../data-structures/compact/sets.ts";
import type { Game, Model, Sound, Screen, Settings } from "../session/contracts.ts";
import type { Solution } from "../../data-structures/types.ts";
import type { Clock } from "../ports.ts";

export function createPlayback(
  model: Model,
  screen: Screen,
  sound: Sound,
  settings: Settings,
  clock: Clock,
) {
  return {
    playable(this: Game, result: Solution) {
      return (
        !!result &&
        result.exact &&
        Number.isInteger(result.lower) &&
        result.moves === result.lower &&
        typeof result.route === "string" &&
        result.route.length === result.moves &&
        model.routeIsLegal(result.route)
      );
    },
    finish(this: Game, result: Solution, elapsed: number) {
      if (!this.playable(result)) {
        this.fail("No shortest sequence was proved. Nothing was played.");
        return;
      }
      model.mode = "ready";
      model.route = result.route;
      model.routeStart = model.board.slice();
      model.solveTime =
        "Solve time: " +
        (elapsed < 1000 ? Math.round(elapsed) + " ms" : (elapsed / 1000).toFixed(2) + " s");
      model.routeMessage =
        "Shortest solution: " + result.moves + (result.moves === 1 ? " move." : " moves.");
      model.message = model.routeMessage;
      if (settings.autoPlay && model.route.length) {
        this.autoPlaying = true;
        model.mode = "playing";
        // Give the result and play link a chance to paint before
        // the first slide. Subsequent slides use the selected speed.
        this.timer = clock.after(this.playNext.bind(this), Math.max(120, this.playbackDelay()));
      }
      screen.draw();
    },
    play(this: Game) {
      if ((model.mode !== "ready" && model.mode !== "paused") || model.played >= model.route.length)
        return;
      sound.open();
      this.autoPlaying = false;
      model.mode = "playing";
      this.playNext();
    },
    hold(this: Game) {
      if (model.mode === "playing") {
        clock.cancel(this.timer);
        this.timer = undefined;
        this.autoPlaying = false;
        model.mode = "paused";
        screen.draw();
      } else {
        if (model.mode === "solved" && model.route) {
          screen.clearCelebration();
          this.seek(0, false);
        }
        this.play();
      }
    },
    restartOrPause(this: Game) {
      if (!model.route) return;
      if (model.mode === "playing") {
        this.hold();
        return;
      }
      screen.clearCelebration();
      this.seek(0, false);
      this.play();
    },
    playbackDelay(this: Game) {
      return screen.speed;
    },
    schedule(this: Game, delay: number = this.playbackDelay()) {
      clock.cancel(this.timer);
      this.timer = undefined;
      const advance =
        model.mode === "playing"
          ? this.playNext.bind(this)
          : model.mode === "hint-playing"
            ? this.hintNext
            : null;
      if (advance) this.timer = clock.after(advance, delay);
    },
    seek(this: Game, index: number, autoplay: boolean) {
      if (!model.routeStart || !model.route) return;
      const n = Math.min(model.route.length, Math.max(0, index));
      const b = model.routeStart.slice();
      let blank = b.indexOf(0),
        lastDestination = blank;
      const previousBlank = model.board.indexOf(0),
        previousStep = model.played;
      for (let i = 0; i < n; i++) {
        const j = model.target(model.route[i], blank);
        lastDestination = blank;
        b[blank] = b[j];
        b[j] = 0;
        blank = j;
      }
      const slide =
        Math.abs(n - previousStep) === 1
          ? {
              from: blank,
              to: previousBlank,
              fast: autoplay && this.playbackDelay() < 100,
            }
          : null;
      if (!slide && previousStep !== n) screen.slide = null;
      model.board = b;
      model.played = n;
      if (!autoplay || n === model.route.length) this.autoPlaying = false;
      if (n === model.route.length) {
        clock.cancel(this.timer);
        this.timer = undefined;
        model.mode = "solved";
        model.message = "Solved!";
      } else {
        model.mode = autoplay ? "playing" : n ? "paused" : "ready";
        model.message = model.routeMessage;
      }
      const previous = screen.lines,
        finished = n === model.route.length && previousStep !== n;
      screen.draw(slide, finished ? lastDestination : undefined);
      if (slide || finished)
        sound.moved(finished, without(screen.lines, previous), slide?.fast, !autoplay);
      this.schedule();
    },
    playNext(this: Game) {
      if (model.mode === "playing") this.seek(model.played + 1, true);
    },
  };
}
