# 15 Puzzle research

How much work can a solver avoid before it starts searching? These experiments
separate two ways to save work. One recognizes a position with a known route.
The other recognizes a sequence of moves with a better equivalent.

## Run from the repository root

Use Node 24.15 or newer in the 24.x line. The experiments run directly in
Node and use the repository's existing TypeScript modules. No server, network
access, or generated website is required.

~~~sh
node research/verify.ts
node research/benchmarks/compare.ts
~~~

To write comparison files under the ignored directory `research/output/`,
run `node research/generate.ts`. Comparisons use parsed values, so
JSON whitespace and final newlines can differ. The exporter leaves the
application inputs alone.

Optional checks with Go 1.21+ and the project's installed TypeScript compiler:

~~~sh
(cd research && go test ./...)
./node_modules/.bin/tsc -p research
~~~

## Where the data came from

| Input | Origin and reproducibility |
| --- | --- |
| [routes.txt](../data/routes.txt) | The Fifteen Arc collection of 7,805 representative paths. Each line contains exactly 80 moves. The [TypeScript reader](route-discovery/read-routes.ts), [Go reader](route-discovery/routes/read.go) and website compiler all read this file directly. |
| [diameter.json](../data/diameter.json) | Twenty board and path records retained from the earlier solver. Seventeen use a corner goal, two an edge goal and one an interior goal. These records are inputs to the experiment. |
| [rewrites.json](../data/rewrites.json) | Rebuilt from board geometry by [discover.ts](move-rewrites/discover.ts), a TypeScript reconstruction of the earlier depth-ten generator. The checked-in file is read only for comparison. |
| [antipode_reference.tsv](../verification/antipode_reference.tsv) | A historical test fixture. [references.ts](diameter/references.ts) reconstructs its contents from the twenty witnesses using all board symmetries and a two-slide neighborhood. |

The original Go experiment embedded a compressed copy of the paths.
The [new Go implementation](route-discovery/routes/expand.go) checks the same
four transformations independently. The verifier hashes the concatenated move
letters using SHA-256. Its expected digest comes from the original decompressed
archive. This catches deletions, edits and reordering while allowing LF or CRLF.

The text file is a historical input. Running the generator produces derived
tables under `research/output/`, including counts per starting board. It does
not rediscover the 7,805 paths or prove their optimality. The
tables below describe the supplied data. They do not establish that every
possible shortest route was collected.

## 1. Discover redundant moves

[Discover the rules](move-rewrites/discover.ts) · [Verify them in the build](../scripts/verify-rewrites.ts)

Label each square by its starting location. Pick one as the blank and explore
legal paths breadth first. Skip immediate reversals. When two paths rearrange
all sixteen labels identically, retain the shorter path. Break ties using
the order U, R, D, L. Repeat from every possible blank square.

For example, starting at square 5 (zero-based), both `RULDRU` and `URDLUR`
swap the same labels into the same final squares. The second path starts with
U, so it wins the tie. A path that already contains a shorter rule needs no
extra rule. Finally replay each proposed pair wherever the first path fits.

**Result:** 350 rules covering 966 legal placements. This experiment can
regenerate the rule list without access to a solution archive.

## 2. Recover starts from paths

[Expand routes](route-discovery/expand.ts) · [Compare the production compiler](../scripts/compile-routes.ts)

In a hexadecimal board, 0 is the blank and a through f denote 10 through 15.
Directions describe blank movement. From the standard goal, undo the last
move, then the preceding move, until the start is recovered. Reversing the
letters alone produces a candidate in this special archive. To undo a path,
also invert each direction.

Each input path supplies four variants through reflection and letter reversal.
They give 31,220 distinct paths from 17 starts. Keep one suffix per board
after zero through four moves. Each suffix of an optimal path is optimal,
because a shorter suffix would shorten the whole path.

| Remaining slides | Distinct boards |
| ---: | ---: |
| 80 | 17 |
| 79 | 34 |
| 78 | 65 |
| 77 | 154 |
| 76 | 280 |

The verifier compares all 550 outputs to the production compiler and plays
every retained path forward with a separate [board model](verification/board.ts).

## 3. Reconstruct the reference fixture

[Transform goals](symmetry/goals.ts) · [Walk the neighborhoods](diameter/references.ts)

Rotate and reflect each start and goal together. Rename tiles by their
transformed goal squares, keeping the blank at zero. Collapse duplicates and
expand two legal slides from each transformed start.

| Historical distance | Rows |
| ---: | ---: |
| 80 | 88 |
| 79 | 192 |
| 78 | 364 |

The 644 rows match the fixture exactly. A legal 80-slide route proves an
upper bound of 80. If its start is known to require 80, a board two moves
away needs at least 78. That observation alone cannot rule out 80 for a
second-ring board. The reconstruction checks the historical labeling
convention. It is not an independent optimality proof.

## 4. Measure pruning without lookup shortcuts

[Run the comparison](benchmarks/compare.ts). Both runs disable archive lookup.
One supplies an empty rewrite table, the other supplies the verified rules.
Both check the expected length and replay the solution. The four cases
come from the [solver regression suite](../tests/solver.test.ts).

| Moves | Visits without rules | Visits with rules |
| ---: | ---: | ---: |
| 26 | 747 | 513 |
| 39 | 48,866 | 74,398 |
| 46 | 289,184 | 218,231 |
| 49 | 3,155,303 | 1,944,982 |

The 39-move case got worse. Visits include the solver's direction trials,
so eliminating paths can change the search order. These four examples
do not estimate performance on random boards. Compare visit counts first.
Elapsed time varies with hardware, runtime warm-up and other processes.
