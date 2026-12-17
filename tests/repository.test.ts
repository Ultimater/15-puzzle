import { test } from "node:test";
import assert from "node:assert/strict";
import { sourceUrl } from "../scripts/repository.ts";

test("source link follows the repository chosen at build time", () => {
  assert.equal(sourceUrl("Ultimater/demo", ""), "https://github.com/Ultimater/demo");
  assert.equal(sourceUrl(undefined, ""), "");
  assert.equal(sourceUrl("Ultimater/demo?redirect", ""), "");
});
