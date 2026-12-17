import { solveCornerHint } from "../../puzzle/hints/search/corner.ts";
import { solveThirdHint } from "../../puzzle/hints/search/third.ts";

self.onmessage = ({ data }) => {
  const { start, goal, third, required, firstLine } = data;
  const result = third
    ? solveThirdHint(start, goal, required)
    : solveCornerHint(start, goal, firstLine);
  postMessage({ result });
};
