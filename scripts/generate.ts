import { redundantPaths } from "./verify-rewrites.ts";
import { mkdir, writeFile } from "node:fs/promises";
import { compileRoutes } from "./compile-routes.ts";

await mkdir("generated", { recursive: true });
await writeFile("generated/routes.json", JSON.stringify(compileRoutes()));
await writeFile("generated/redundant-paths.json", JSON.stringify(redundantPaths()));
