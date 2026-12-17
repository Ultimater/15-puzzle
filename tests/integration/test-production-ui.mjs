import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { JSDOM, VirtualConsole } from "jsdom";

const read = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
const goal = "1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,0";
const start = "1,2,3,4,5,6,7,8,9,10,11,12,13,14,0,15";
const errorLog = [],
  jobs = [];
const consoleCapture = new VirtualConsole();
consoleCapture.on("jsdomError", (error) => errorLog.push(error));
consoleCapture.on("error", (error) => errorLog.push(error));
const dom = new JSDOM(read("../../dist/index.html"), {
  url: "https://local.invalid/#puzzle=" + start + "&goal=" + goal,
  runScripts: "outside-only",
  pretendToBeVisual: true,
  virtualConsole: consoleCapture,
});
try {
  const w = dom.window;
  w.matchMedia = () => ({ matches: true });
  w.Worker = class {
    constructor(url) {
      this.url = String(url);
      jobs.push(this);
    }
    postMessage(input) {
      this.input = input;
    }
    terminate() {
      this.terminated = true;
    }
    // Execute the real built worker, not an invented shortest result.
    finish() {
      const scope = { self: {}, postMessage: (data) => this.onmessage({ data }) };
      runInNewContext(read("../../dist" + new URL(this.url).pathname), scope);
      return scope.self.onmessage({ data: this.input });
    }
  };
  w.eval(read("../../dist/assets/app.js"));
  const $ = (selector) => w.document.querySelector(selector);
  const board = (id) =>
    Array.from(
      w.document.querySelectorAll("#" + id + " .tile"),
      (tile) => tile.textContent || "0",
    ).join();
  const until = async (condition, label) => {
    for (let i = 0; i < 200; i++) {
      if (condition()) return;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    assert.fail(label);
  };
  const click = async (selector) => {
    assert.ok($(selector), selector);
    $(selector).click();
    await new Promise((resolve) => setTimeout(resolve, 20));
  };

  await until(() => $("#puzzle"), "React mounted");
  assert.equal(board("puzzle"), start);
  assert.equal(board("goal"), goal);
  assert.equal($("#puzzle-settings").hidden, true);
  assert.equal($("#puzzle .tile:nth-child(11)").disabled, true, "completed lines lock by default");
  assert.equal($("#solver-source"), null);
  assert.equal($("#route-panel"), null);

  await click("#settings-toggle");
  assert.equal($("#settings-toggle").getAttribute("aria-expanded"), "true");
  await click("#settings-lock-lines");
  assert.equal($("#puzzle .tile:nth-child(11)").disabled, false);
  assert.equal(w.localStorage.getItem("puzzle-lock-lines"), "off");
  await click("#show-coordinates");
  assert.equal($("#puzzle-coordinates").hidden, true);
  assert.equal($("#goal-coordinates").hidden, true);
  await click("#goal .tile:nth-child(6)");
  assert.equal($("#goal-square").value, "5");
  assert.equal($("#randomize-goal").checked, false);
  assert.equal(board("goal"), goal, "selecting a next goal does not change the active goal");
  assert.equal(w.location.hash.includes("goal=" + goal), true);

  await click("#settings-auto-play");
  await click("#solve");
  const canceled = jobs.at(-1);
  assert.match(canceled.url, /\/workers\/solve\.js$/);
  assert.equal($("#play-solution-link").hidden, true);
  await click("#solve");
  const live = jobs.at(-1);
  assert.notEqual(live, canceled);
  assert.equal(canceled.terminated, true);
  canceled.finish();
  assert.equal($("#status").textContent, "Searching for a shortest solution…");
  await live.finish();
  await until(() => !$("#play-solution-link").hidden, "exact worker result rendered");
  assert.equal($("#status").textContent, "Shortest solution: 1 move.");
  assert.equal(board("puzzle"), start, "autoplay off");
  await click("#play-solution-link");
  await until(() => board("puzzle") === goal, "verified route played");
  assert.equal($("#status").textContent, "Solved!");
  assert.equal($("#puzzle").classList.contains("is-solved"), true);
  assert.equal($("#goal").classList.contains("is-solved"), true);
  assert.equal($("#solved-overlay").hidden, false);

  await click("#reset-puzzle");
  assert.equal(board("puzzle"), start);
  assert.equal($("#status").textContent, "Puzzle reset.");
  assert.equal($("#play-solution-link").hidden, true);
  await click("#puzzle .tile:nth-child(16)");
  assert.equal(board("puzzle"), goal, "manual move still works");

  await click("#new-puzzle");
  assert.equal(
    Array.from($("#goal").children).findIndex((tile) => !tile.textContent),
    5,
  );
  assert.equal(
    w.location.hash,
    "#puzzle=" + start + "&goal=" + goal,
    "default play leaves the URL untouched",
  );
  assert.equal($("#puzzle .tile:disabled.blank").disabled, true);

  if ($("#puzzle-settings").hidden) await click("#settings-toggle");
  assert.equal($("#solver-research"), null);
  await click("#settings-toggle");
  w.history.replaceState(null, "", "?puzzle=2,3,11,4,5,1,6,0,9,14,7,8,13,10,15,12");
  w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  await until(() => board("goal") === goal, "load 26-move position");
  assert.equal(board("puzzle"), "2,3,11,4,5,1,6,0,9,14,7,8,13,10,15,12");
  assert.equal(board("goal"), goal);
  assert.equal($("#puzzle-settings").hidden, true);

  await click("#solve");
  await jobs.at(-1).finish();
  await until(
    () => $("#status").textContent === "Shortest solution: 26 moves.",
    "linked puzzle still takes 26 moves",
  );
  const originalHash = w.location.hash;
  await click("#play-solution-link");
  await click("#share-tab");
  const frozen = $("#share-url").value;
  await new Promise((resolve) => setTimeout(resolve, 750));
  assert.equal($("#share-url").value, frozen);
  await click("#play-tab");
  await until(() => board("puzzle") === goal, "playback continued while sharing");
  await click("#share-tab");
  assert.equal($("#use-scramble").checked, true);
  assert.equal(
    new URL($("#share-url").value).searchParams.get("puzzle"),
    "2,3,11,4,5,1,6,0,9,14,7,8,13,10,15,12",
  );
  await click("#use-scramble");
  assert.equal(new URL($("#share-url").value).searchParams.get("puzzle"), goal);
  await click("#use-scramble");
  await click("#play-tab");
  assert.equal(board("puzzle"), goal, "sharing the scramble preserves the solved game");
  await click("#reset-puzzle");
  await click("#setup-tab");
  assert.equal(w.document.querySelectorAll(".editor textarea").length, 1);
  for (let blank = 0; blank < 16; blank++) {
    await click(".goal-picker button:nth-child(" + (blank + 1) + ")");
    const expected = Array.from({ length: 15 }, (_, i) => i + 1);
    expected.splice(blank, 0, 0);
    const actual = Array.from(w.document.querySelectorAll(".goal-picker button"), (b) =>
      Number(b.textContent),
    );
    assert.deepEqual(actual, expected);
  }
  await click(".editable button:nth-child(1)");
  await click(".editable button:nth-child(2)");
  assert.equal($("#play-tab").disabled, true);
  assert.equal($("#share-tab").disabled, true);
  assert.match($(".invalid").textContent, /Unreachable/);
  await click(".editor .boards .text-button");
  await click(".editable button:nth-child(7)");
  await click(".editable button:nth-child(8)");
  await click("#share-tab");
  const draftLink = $("#share-url").value;
  await click("#setup-tab");
  await click("#play-tab");
  const edited = "2,3,11,4,5,1,0,6,9,14,7,8,13,10,15,12";
  assert.equal(new URL(draftLink).searchParams.get("puzzle"), edited);
  assert.equal(board("puzzle"), edited);
  await click("#puzzle button:nth-child(8)");
  await click("#reset-puzzle");
  assert.equal(board("puzzle"), edited);
  assert.equal($("#share-url"), null);
  await click("#share-tab");
  assert.equal($("#puzzle"), null);
  assert.equal($("#share-url").value.includes("solve="), false);
  const plain = $("#share-url").value;
  assert.equal(new URL(plain).searchParams.has("solve"), false);
  assert.equal($("#share-url").readOnly, true);
  await click("#copy-link");
  assert.equal($("#share-url").selectionEnd, plain.length);
  await click(".compact-choice input");
  assert.ok($("#share-url").value.length < plain.length);
  assert.equal(w.localStorage.getItem("puzzle-compact-links"), "on");
  assert.equal(w.location.hash, originalHash);
  await click("#play-tab");
  await click("#share-tab");
  assert.equal($(".compact-choice input").checked, true);
  await click("#settings-toggle");
  assert.equal($("#compact-links").checked, true);
  await click("#sync-url");
  assert.ok(w.location.hash.startsWith("#puzzle="));
  assert.ok(!w.location.hash.includes(","));
  await click("#sync-url");
  await click("#compact-links");
  assert.equal($(".compact-choice input").checked, false);
  assert.equal(w.localStorage.getItem("puzzle-compact-links"), "off");
  await click("#settings-toggle");
  const shared = plain;
  let copied;
  w.navigator.clipboard = {
    writeText: async (text) => {
      copied = text;
    },
  };
  await click("#copy-link");
  assert.equal(copied, shared);
  assert.equal($("#share-url").value, plain);
  assert.equal(new URL(shared).searchParams.get("puzzle"), edited);
  assert.equal(w.location.hash, originalHash);
  await click("#play-tab");
  assert.equal($("#share-url"), null);
  await click("#puzzle button:nth-child(8)");
  await click("#share-tab");
  assert.equal($("#use-scramble").checked, false);
  await click("#use-scramble");
  await until(() => $("#share-url").value === plain, "share the original scramble");
  await click("#play-tab");
  await click("#reset-puzzle");
  await click("#settings-toggle");
  await click("#sync-url");
  assert.ok(w.location.hash.includes(edited));
  await click("#sync-url");
  assert.equal(w.location.hash, "");
  await click("#new-puzzle");
  assert.equal(w.location.hash, "");
  const previous = jobs.length;
  w.history.replaceState(null, "", shared + "&solve=1");
  w.dispatchEvent(new w.HashChangeEvent("hashchange"));
  await until(() => board("puzzle") === edited, "legacy link restores the position");
  assert.equal(jobs.length, previous);
  assert.equal(errorLog.length, 0, errorLog.map(String).join("\n"));
  console.log(
    "PASS React production mount, sharing preview, settings, locking, fixed goal, worker cancellation, exact playback, reset, manual play, and 26-move example.",
  );
} finally {
  dom.window.close();
}
