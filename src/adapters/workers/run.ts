import type { GameServices } from "../../game/ports.ts";

export const runJob: GameServices["runJob"] = (kind, input, deliver) => {
  const url = new URL("./workers/" + kind + ".js", document.baseURI);
  const worker = new Worker(url);
  worker.onmessage = (event) => deliver(event.data);
  worker.onerror = (event) => {
    event.preventDefault();
    deliver({ error: "This browser could not run the background solver." });
  };
  try {
    worker.postMessage(input);
  } catch (error) {
    worker.terminate();
    throw error;
  }
  return { cancel: () => worker.terminate() };
};
