# Search data

These are versioned inputs. Nothing is fetched during generation.

- **routes.txt** contains 7,805 representative 80-move routes from the Fifteen Arc experiments, one per line. The [route compiler](../scripts/compile-routes.ts) reverses moves from the standard goal to recover starts. Reflection and reversal give 31,220 paths. It retains a single witness for each distinct board reached within the first four moves. A suffix of a shortest path is shortest, since any shortcut would also shorten the full path.
- **diameter.json** stores additional 80-move witnesses. Each entry contains a representative goal blank index, a hexadecimal board string and a route. Symmetry lets multiple goals reuse a witness.
- **rewrites.json** records 350 pairs of equivalent local paths. [The verifier](../scripts/verify-rewrites.ts) checks every legal starting square. A replacement must produce the same permutation and either shorten the path or come earlier in U, R, D, L order. Only the redundant paths enter the search worker.
- **../verification/antipode_reference.tsv** is a test fixture containing goal, start and expected distance. The runtime never reads it.

The [route tests](../tests/routes.test.ts) replay all 550 generated witnesses and compare 644 reference distances. Replay checks legality and the endpoint. The 80-move starting distances come from the research data.
