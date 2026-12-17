# 15 Puzzle

[![Check puzzle](https://github.com/Ultimater/15-puzzle/actions/workflows/check.yml/badge.svg?branch=master)](https://github.com/Ultimater/15-puzzle/actions/workflows/check.yml)
[![Puzzle research](https://github.com/Ultimater/15-puzzle/actions/workflows/research.yml/badge.svg?branch=master)](https://github.com/Ultimater/15-puzzle/actions/workflows/research.yml)

**[Play the live demo](https://www.ultimater.net/15-puzzle/)**

A sliding puzzle that finds a shortest solution in the browser. Play by hand, ask for one line of help, or watch the solver reconstruct a route. Choose any of the 16 blank locations for the goal.

The interface uses React and TypeScript. Two Web Workers handle solving and hints. All search runs on the player's device. Static hosting is enough.

## Run it

Use Node 24.15 or later in the 24.x series and npm.

```sh
npm ci
npm run dev
```

Open [localhost:4173](http://localhost:4173). The development command builds once and serves the result. After editing, run `npm run build` in another terminal and refresh the page.

[Try a 26-move puzzle](http://localhost:4173/?puzzle=2,3,11,4,5,1,6,0,9,14,7,8,13,10,15,12). Turn off **Auto-play solution** in Settings, then press **Solve**. Check the move count before starting playback. Open **Share** after solving to see the original scramble again.

## Where dependencies enter

[main.tsx](src/main.tsx) creates the game and supplies the browser services. [ports.ts](src/game/ports.ts) lists the functions the game needs. To change how jobs run, implement `runJob` and return a cancellation handle. The game never constructs a Worker. [session.test.ts](tests/session.test.ts) runs a session entirely in Node and delivers a stale reply on purpose.

| Folder | Responsibility |
| --- | --- |
| [data-structures](src/data-structures) | Board operations, coordinates, line sets, search queues and compact storage |
| [puzzle](src/puzzle) | Rules for exact solving, staged hints and replay checks |
| [game](src/game) | Session state, job cancellation, playback and preferences |
| [adapters](src/adapters) | Browser APIs, worker entry points and generated data |
| [interface](src/interface) | React components and styles |

The [solver adapter](src/adapters/data/solver.ts) supplies an archive lookup and a table of redundant moves. The [independent search test](tests/search.test.ts) disables both and compares 414 positions with breadth-first search. [Architecture tests](tests/architecture.test.ts) check local dependencies and keep bit operations inside the compact data structures.

## Research · Go and TypeScript

The same puzzle has two independent solvers. The browser uses TypeScript and
Web Workers. The [Go engine](research/internal/search/search.go) solves from
the board alone, without looking up archived solutions. Both engines can
return different moves for the same puzzle. The [comparison](research/benchmarks/cross-check.ts)
replays both routes and checks that their lengths agree.

**Try a position with two shortest solutions.** From the repository root,
run the following with Go 1.21 or newer.

```sh
(cd research && go run ./cmd/discover)
```

Both `RDLURD` and `DRULDR` solve the example in six moves. The discovery
tool finds them by walking outward from the goal, then following every
path back that decreases the distance at each step.

| Explore | What to look for |
| --- | --- |
| [Walking distance](research/internal/search/heuristic/walking.go) | How row and column projections give a lower bound without counting a move twice |
| [Search](research/internal/search/traversal.go) | How repeated depth limits and pruning find an optimal route |
| [Concurrent benchmarks](research/internal/batch/pool.go) | Bounded workers, cancellation and deterministic result ordering |
| [Route verification](research/cmd/verify/main.go) | How 7,805 recorded paths expand into 31,220 legal routes |
| [Research notes](research/README.md) | Data origins, reproducible experiments, benchmarks and limitations |

```sh
(cd research && go run ./cmd/solve --board 063427b85dcfa9e1)
(cd research && go run ./cmd/benchmark --workers 8 --count 100)
(cd research && go test ./...)
node research/benchmarks/cross-check.ts
```

The [research workflow](.github/workflows/research.yml) runs independently
of the website checks. **Deploy only `dist/`** after `npm run build`.
The site requires no Go installation, backend service or research files.

## Read the code

Start with [solvePuzzle](src/puzzle/solver/solve.ts). It fits the main decisions in one function. For a worked example, read [the shortest-route tests](tests/solver.test.ts) alongside it.

| If you want to change… | Start here |
| --- | --- |
| Page layout or controls | [PuzzleApp.tsx](src/interface/PuzzleApp.tsx) |
| Editing, play and sharing tabs | [Workspace.tsx](src/interface/tabs/Workspace.tsx) |
| What makes a slide legal | [board.ts](src/data-structures/board/board.ts) |
| Responding to clicks and cancelling jobs | [puzzle-controller.ts](src/game/session/puzzle-controller.ts) |
| Starting a solve | [search.ts](src/game/jobs/search.ts) |
| Checking and playing the result | [playback.ts](src/game/playback/playback.ts) |
| Selecting the next hint | [hints.ts](src/game/jobs/hints.ts) |
| Normal and compact URLs | [links.ts](src/adapters/browser/links.ts) |
| Generating the site | [build.ts](scripts/build.ts) |

A board is a row-major array of 16 numbers. Zero is the blank. Route letters U, R, D and L describe the blank's motion. For instance, in `123456789abcde0f`, the blank moves right to solve the puzzle. The equivalent decimal input ends in `13,14,0,15`.

### Following a move

Take the row `3 1 2 _`. All three tiles belong in this row. Keeping 1 and 2 in order means 3 has to step out and come back. That costs at least two extra slides. The test in [search.test.ts](tests/search.test.ts) checks this example.

The hint worker tracks the blank and four target tiles. [tracked.ts](src/data-structures/search/tracked.ts) explains how five positions give one queue index. [groups.ts](src/data-structures/lines/groups.ts) names the rows and columns. Only [sets.ts](src/data-structures/compact/sets.ts) and [grid.ts](src/data-structures/compact/grid.ts) need bit operations in the application. The latter checks which squares the blank can reach when almost no spare moves remain.

### How the search works

1. Check the tile set and parity. Reject an unreachable goal before exploring moves.
2. Look for a verified route in the small [archive](src/puzzle/solver/archive/diameter.ts).
3. Count the minimum horizontal and vertical slides for each tile. Add [line conflicts](src/puzzle/solver/search/conflicts.ts) during search when tiles must leave a row or column to pass one another.
4. [Search by increasing length](src/puzzle/solver/search/proof.ts). The solver tries both directions and measures the work. A search that runs out of its trial budget proves nothing. The first feasible length after eliminating shorter ones is optimal.
5. Replay the route before returning it. The UI checks it again before playback. Starting another puzzle cancels the worker and invalidates old replies.

Some arbitrary scrambles can take much longer than the archived 80-move examples. A shortcut lookup and a full search measure different work.

## Check and build

| Command | What it does |
| --- | --- |
| `npm test` | Generate data, type-check, build and run unit and integration tests |
| `npm run test:unit` | Exercise the TypeScript modules without building the page |
| `npm run typecheck` | Generate the required imports and run strict TypeScript checks |
| `npm run build` | Produce the static website in `dist/` |
| `npm run format` | Format source, scripts and tests with Prettier |

The [GitHub workflow](.github/workflows/check.yml) runs checks on pushes and pull requests and uploads a website artifact on success. It does not deploy. The hosted files use relative paths and can run from a subdirectory. Serve them over HTTP or HTTPS so workers can load.

### Source link

In GitHub Actions, builds for repositories under **Ultimater** automatically use the current repository name. The footer says **See source code on GitHub**. Local builds hide the link unless you set `repositoryName` in [repository.ts](scripts/repository.ts) or provide `GITHUB_REPOSITORY=Ultimater/your-repository` to the build. Use the repository name alone for the file setting. Choose a public repository if visitors should be able to read it.

### What belongs in Git

Commit the source, scripts, tests, data, verification fixtures, workflow and lockfile. The build recreates `generated/` and `dist/`. Both are ignored, along with installed dependencies. See [the data notes](data/README.md) for the build inputs.

[License and original project](LICENSE)
