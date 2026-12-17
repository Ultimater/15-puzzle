import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import ts from "typescript";

const allowed: Record<string, string[]> = {
  "data-structures": ["data-structures"],
  puzzle: ["puzzle", "data-structures"],
  game: ["game", "puzzle", "data-structures"],
  interface: ["interface", "game", "data-structures", "puzzle"],
};

test("only composition roots select adapters and only compact structures use bit operations", () => {
  const files = readdirSync("src", { recursive: true, encoding: "utf8" });
  for (const file of files) {
    if (!/\.tsx?$/.test(file)) continue;
    const path = resolve("src", file);
    const source = ts.createSourceFile(file, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
    const layers = allowed[file.split("/")[0]];
    function inspect(node: ts.Node) {
      if (layers && ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const name = node.moduleSpecifier.text;
        if (name.startsWith(".")) {
          const target = relative("src", resolve(dirname(path), name)).split("/")[0];
          assert.ok(layers.includes(target), file + " imports " + name);
        }
      }
      if (!file.startsWith("data-structures/compact/")) {
        if (ts.isBinaryExpression(node))
          assert.doesNotMatch(node.operatorToken.getText(source), /^(?:[&|^]|<<|>>>?)=?$/, file);
        if (ts.isPrefixUnaryExpression(node))
          assert.notEqual(node.operator, ts.SyntaxKind.TildeToken, file);
      }
      ts.forEachChild(node, inspect);
    }
    inspect(source);
  }
});
