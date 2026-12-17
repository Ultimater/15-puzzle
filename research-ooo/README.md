# 15 Puzzle research

How much work can a solver avoid before it starts searching? These experiments
separate two ways to save work. One recognizes a position with a known route.
The other recognizes a sequence of moves with a better equivalent.

## Run from the repository root

Use Node 24.15 or newer in the 24.x line. The TypeScript experiments below run directly in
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

## Go engine

The [solver](internal/search/search.go) uses iterative deepening A* with a
walking-distance lower bound. It accepts any valid goal ordering. Use one
hexadecimal character per square, in reading order. Zero is the blank.
U, R, D and L describe the blank's movement.

From the repository root, enter the Go module once. All commands in this
block run inside that directory.

```sh
cd research
go run ./cmd/solve --board 063427b85dcfa9e1
go run ./cmd/solve --board 24c3a9d85e106f7b --goal 123456789abc0def --timeout 1m
go run ./cmd/discover --board 123456789a0fdecb --depth 6
go run ./cmd/verify --board 123456789abcde0f --route R
go run ./cmd/verify
go run ./cmd/benchmark --workers 8 --count 100 --slides 30 --seed 15
go test ./...
go test -race ./...
go test -bench=. -benchmem ./...
go vet ./...
```

### Why walking distance works

Imagine the numbered tiles can rearrange freely within their current row.
Only the number of tiles destined for each goal row matters. Moving a tile
between rows still costs one slide and moves the blank the opposite way.
[Build a table](internal/search/heuristic/table.go) by counting slides from
the finished projection with breadth-first search. Repeat the idea for columns.

A vertical slide changes only the row projection and a horizontal slide changes
only the column projection. Their minimum costs add to a lower bound on the
full puzzle. The solver increases that bound in steps of two because each
move changes the blank's checkerboard color. It skips immediate reversals
and branches whose lower bound exceeds the remaining budget. The first
completed route is therefore shortest. A timeout returns an error.

The tables are built lazily in memory, shared across workers and keyed by the
goal blank's line. The solver reads no route files. Initial table construction
can finish before cancellation is observed. Very hard scrambles can exceed
the default 30-second budget. Use `--timeout 2m` for a longer run or Ctrl+C
to cancel. That limit covers the batch as a whole for the benchmark command.

### Three ways to check the answer

1. [Discovery](internal/discovery/discover.go) independently builds exact
   distances up to a selected radius (maximum 16). It streams every shortest
   path for a start in that radius. It does not regenerate the historical
   80-move collection.
2. [Tests](internal/search/search_test.go) compare the solver with every
   position within seven slides of a goal for each of the 16 blank locations.
3. [Verification](cmd/verify/main.go) replays a supplied route or the expanded
   archive. Replay proves a legal finish. It cannot exclude a shorter path.

### Comparing the two engines

Run `node research/benchmarks/cross-check.ts` from the repository root.
Node invokes Go with one worker and a fixed seed. Both engines solve the
same 101 positions without route lookups. Every output is replayed against a
separate string model. The first case warms both engines. Only the next 100
contribute to median and 95th-percentile timings. Process startup and compilation
are excluded. Algorithm, implementation and runtime all differ, so these
timings do not isolate the effect of language choice.

The Go batch command includes cold table creation in its measurements.
Workers solve different boards concurrently. Each writes to its own output
slot, and a failure cancels the remaining queue. Use `--json` for individual
results. A 30-slide scramble can have a shorter solution. Random walks do
not sample all reachable positions uniformly.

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
