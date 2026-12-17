import { members } from "../../data-structures/lines/groups.ts";
import { without } from "../../data-structures/compact/sets.ts";
import type { Game, Model, Sound, Screen } from "../session/contracts.ts";
import type { WorkerReply } from "../../data-structures/types.ts";
import { lineHintMask, cornerHintTargets, checkLineHint } from "../../puzzle/hints/lines/lines.ts";
import { thirdHintPlan, checkThirdHint } from "../../puzzle/hints/search/third.ts";

export function createHints(model: Model, screen: Screen, sound: Sound) {
  return {
    hintPlan(this: Game, completed: number) {
      // Count safe lines on the current board, regardless of who placed them.
      const matched = lineHintMask(model.board, model.goal);
      const finished = members(completed);
      if (finished.length >= 3) return null;
      if (finished.length === 2) {
        const plan = thirdHintPlan(model.board, model.goal, completed);
        return plan?.allowed
          ? { firstLine: null, third: true, required: completed, allowed: plan.allowed }
          : null;
      }
      const firstLine = finished[0] ?? null;
      const allowed = without(cornerHintTargets(model.goal, firstLine), matched);
      return allowed ? { firstLine, third: false, required: 0, allowed } : null;
    },
    startHint(this: Game) {
      if (this.hintDisabled()) return;
      const plan = this.hintPlan(screen.lines);
      if (!plan) return;
      const { firstLine, third, required, allowed } = plan;
      sound.open();
      this.reset();
      model.mode = "hint-searching";
      model.message = third
        ? "Looking for one more line…"
        : firstLine === null
          ? "Looking for an outside row or column…"
          : "Looking for the perpendicular edge…";
      screen.draw();
      const id = this.run,
        input = {
          start: model.board.slice(),
          goal: model.goal.slice(),
          firstLine,
          third,
          required,
        };
      const deliver = (packet: WorkerReply) => {
        if (id !== this.run || model.mode !== "hint-searching") return;
        this.stopSearch();
        if (packet.error) {
          this.fail("Couldn’t run the one-line hint.");
          return;
        }
        const hint = third
          ? checkThirdHint(input.start, input.goal, packet.result?.route ?? "", required)
          : checkLineHint(input.start, input.goal, packet.result?.route ?? "", allowed);
        if (!hint) {
          this.fail(
            third
              ? "No one-line hint found that leaves the puzzle unsolved."
              : firstLine === null
                ? "No outside line hint found without disturbing completed lines or finishing the puzzle."
                : "No safe perpendicular edge hint found from this position.",
          );
          return;
        }
        const name = (hint.line < 4 ? "Row " : "Column ") + ((hint.line % 4) + 1);
        model.mode = "hint-playing";
        model.message = "Completing " + name.toLowerCase() + "…";
        screen.draw();
        let step = 0;
        this.hintNext = () => {
          if (id !== this.run || model.mode !== "hint-playing") return;
          const to = model.board.indexOf(0),
            from = model.target(hint.route[step], to);
          if (!model.move(from)) {
            this.fail("The one-line hint was interrupted.");
            return;
          }
          step++;
          if (step === hint.route.length) {
            this.hintNext = null;

            model.mode = "idle";
            model.message =
              name +
              " complete. " +
              (firstLine === null || third ? "The rest is yours." : "Corner complete.");
          }
          this.show({ from, to, fast: this.playbackDelay() < 100 });
          this.schedule();
        };
        this.schedule(Math.max(120, this.playbackDelay()));
      };
      try {
        this.job = this.runJob("hint", input, deliver);
      } catch {
        this.fail("Couldn’t run the one-line hint.");
      }
    },
  };
}
