import { createRoot } from "react-dom/client";
import { PuzzleApp } from "./interface/PuzzleApp.tsx";
import { createPuzzleController } from "./game/session/puzzle-controller.ts";
import "./interface/styles.css";
import { browserServices, browserSharing } from "./adapters/browser/services.ts";

const session = createPuzzleController(browserServices());
createRoot(document.getElementById("root")!).render(
  <PuzzleApp session={session} sharing={browserSharing()} />,
);
