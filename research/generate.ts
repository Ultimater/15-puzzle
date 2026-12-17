import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { discover } from "./move-rewrites/discover.ts";
import { readSeed, expand } from "./route-discovery/expand.ts";
import { references, type Witness } from "./diameter/references.ts";

// Only the compressed seed and the original 20 witnesses are required.
const input = new URL("../data/diameter.json", import.meta.url);
const seeds: Witness[] = JSON.parse(readFileSync(input, "utf8"));
const rows = references(seeds);
const { rules } = discover();
const words = readSeed();
const { starts, suffixes } = expand(words);

const output = new URL("./output/", import.meta.url);
mkdirSync(output, { recursive: true });
function save(name: string, contents: string) {
  writeFileSync(new URL(name, output), contents + "\n");
}
save("routes.txt", words.join("\n"));
save("rewrites.json", JSON.stringify(rules, null, 2));
save("antipode_reference.tsv", rows.join("\n"));
save("shortcuts.json", JSON.stringify(Object.fromEntries(suffixes), null, 2));
save(
  "paths-per-board.tsv",
  [...starts]
    .sort()
    .map((pair) => pair.join("\t"))
    .join("\n"),
);
