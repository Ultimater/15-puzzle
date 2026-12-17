import {createArchive} from "../../puzzle/solver/archive/diameter.ts";
import {createSolver} from "../../puzzle/solver/solve.ts";
import {buildTable} from "../../data-structures/search/grammar.ts";

import routes from "../../../generated/routes.json" with { type: "json" };
import antipodes from "../../../data/diameter.json" with { type: "json" };
import rules from "../../../generated/redundant-paths.json" with {type:"json"};

// Assemble these once per solver worker. The page never loads the archive.
export const knownSolution=createArchive(routes,antipodes);
export const solvePuzzle=createSolver(knownSolution,buildTable(rules));
