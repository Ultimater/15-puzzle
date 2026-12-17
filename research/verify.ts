import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { discover } from "./move-rewrites/discover.ts";
import { readRoutes } from "./route-discovery/read-routes.ts";
import { expand } from "./route-discovery/expand.ts";
import { references, type Witness } from "./diameter/references.ts";
import { compileRoutes } from "../scripts/compile-routes.ts";
import { redundantPaths } from "../scripts/verify-rewrites.ts";
import { orderedGoal, replay } from "./verification/board.ts";

function read(path: string) {
  return readFileSync(new URL("../" + path, import.meta.url), "utf8").trim();
}

const { rules, embeddings } = discover();
assert.deepEqual(rules, JSON.parse(read("data/rewrites.json")));
assert.deepEqual(
  rules.map((rule) => rule.path),
  redundantPaths(),
);
assert.equal(embeddings, 966);
console.log(rules.length, "rewrite rules verified across", embeddings, "placements");

const seeds: Witness[] = JSON.parse(read("data/diameter.json"));
assert.equal(seeds.length, 20);
const rows = references(seeds);
assert.deepEqual(rows, read("verification/antipode_reference.tsv").split(/\r?\n/).sort());
console.log(seeds.length, "witnesses replayed and", rows.length, "reference rows matched");

const words = readRoutes();
// Check the original move stream regardless of operating system line endings.
assert.equal(words.length, 7805);
const fingerprint = createHash("sha256").update(words.join("")).digest("hex");
assert.equal(
  fingerprint,
  "8aa9ec2716765a738a34a6c5296e4a5a2f3c8e3ad93c24c27f0712ab7afdc3e1",
  "Historical route collection changed",
);
const { starts, suffixes, total } = expand(words);
const cornerSeeds = seeds.filter(([blank]) => blank === 15).map(([, start]) => start);
assert.deepEqual([...starts.keys()].sort(), cornerSeeds.sort());
assert.equal(suffixes.size, 550);
assert.deepEqual(Object.fromEntries(suffixes), compileRoutes());
for (const [start, path] of suffixes) assert.equal(replay(start, path), orderedGoal(15));
console.log(
  words.length,
  "representative paths expanded to",
  total,
  "paths from",
  starts.size,
  "starts and",
  suffixes.size,
  "shortcuts",
);
