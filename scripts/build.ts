import { build, type BuildOptions } from "esbuild";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import { sourceUrl } from "./repository.ts";

const defaults: BuildOptions = {
  bundle: true,
  minify: true,
  target: ["es2022"],
  legalComments: "linked",
};

async function buildPage() {
  await mkdir("dist", { recursive: true });
  await copyFile("src/index.html", "dist/index.html");
  await build({
    ...defaults,
    entryPoints: ["src/main.tsx"],
    outfile: "dist/assets/app.js",
    format: "esm",
    jsx: "automatic",
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      GITHUB_URL: JSON.stringify(sourceUrl(process.env.GITHUB_REPOSITORY)),
    },
  });
}

async function buildWorkers() {
  await build({
    ...defaults,
    entryPoints: ["src/adapters/workers/solve.ts", "src/adapters/workers/hint.ts"],
    outdir: "dist/workers",
    format: "iife",
  });
}

async function buildQrEncoder() {
  const license = await readFile("src/adapters/browser/qr-license.txt", "utf8");
  await build({
    ...defaults,
    entryPoints: ["src/adapters/browser/qr.ts"],
    outfile: "dist/assets/qr.js",
    format: "esm",
    banner: { js: "/*! " + license + " */" },
  });
}

await Promise.all([buildPage(), buildWorkers(), buildQrEncoder()]);
