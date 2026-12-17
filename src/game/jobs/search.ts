import type { Game, Model, Screen, Sound } from "../session/contracts.ts";
import type { WorkerReply } from "../../data-structures/types.ts";
import type { Clock } from "../ports.ts";

export function createSearch(model: Model, screen: Screen, sound: Sound, clock: Clock) {
  return {
    start(this: Game) {
      sound.open();
      if (model.solved()) {
        if (model.route) model.resultDismissed = !model.resultDismissed;
        this.show(false);
        return;
      }
      this.reset();
      const startedAt = clock.now();
      const id = this.run;
      model.mode = "searching";
      model.message = "Searching for a shortest solution…";
      screen.draw();

      // Discard a reply if the player started a different puzzle or search.
      const deliver = ({ result, error }: WorkerReply) => {
        if (id !== this.run || model.mode !== "searching") return;
        this.stopSearch();
        if (!result || !("exact" in result)) {
          this.fail(error ?? "No solution returned.");
          return;
        }
        this.finish(result, clock.now() - startedAt);
      };
      try {
        this.job = this.runJob("solve", { start: model.board, goal: model.goal }, deliver);
      } catch {
        this.fail("This browser could not run the background solver.");
      }
    },
  };
}
