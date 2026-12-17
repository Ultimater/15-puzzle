import { solvePuzzle } from "../../adapters/data/solver.ts";

self.onmessage = ({ data }) => {
  try {
    const result = solvePuzzle(data.start, data.goal);
    postMessage({ result });
  } catch (error) {
    postMessage({ error: String(error) });
  }
};
