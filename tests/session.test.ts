import test from "node:test";
import assert from "node:assert/strict";
import { createPuzzleController } from "../src/game/session/puzzle-controller.ts";
import type { GameServices } from "../src/game/ports.ts";
import type { WorkerReply } from "../src/data-structures/types.ts";
import { standardGoal, swapTiles } from "../src/data-structures/board/position.ts";

test("a cancelled solver cannot overwrite the next position", () => {
  const goal = standardGoal;
  const board = swapTiles(goal, 14, 15);
  let cancelled = false;
  let reply: (packet: WorkerReply) => void = () => assert.fail("No job started");
  const services: GameServices = {
    clock: { now: () => 0, after: () => assert.fail("Unexpected playback"), cancel() {} },
    random: () => 0.25,
    reducedMotion: () => true,
    storage: { getItem: () => null, setItem() {} },
    createSound: () => ({ open() {}, mute() {}, play() {}, moved() {} }),
    readPosition: () => ({ board, goal }),
    syncHash: () => assert.fail("URL changes must be opt-in"),
    listen: () => () => {},
    runJob(kind, input, deliver) {
      assert.equal(kind, "solve");
      assert.deepEqual(input.start, board);
      reply = deliver;
      return {
        cancel() {
          cancelled = true;
        },
      };
    },
  };
  const session = createPuzzleController(services);
  session.actions.solve();
  assert.equal(session.getSnapshot().mode, "searching");
  session.actions.applyPosition({ board: swapTiles(goal, 11, 15), goal });
  assert.ok(cancelled);
  const next = session.getSnapshot();
  reply({ result: { route: "R", moves: 1, lower: 1, expanded: 1, exact: true } });
  assert.equal(session.getSnapshot(), next);
});
