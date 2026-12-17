import { runJob } from "../workers/run.ts";
import type { GameServices, Sharing } from "../../game/ports.ts";
import { createPuzzleAudio } from "./puzzle-audio.ts";
import { positionLink, readLink, syncHash } from "./links.ts";

export function browserServices(): GameServices {
  return {
    clock: {
      now: () => performance.now(),
      after: (callback, delay) => window.setTimeout(callback, delay),
      cancel: (timer) => window.clearTimeout(timer),
    },
    random: Math.random,
    reducedMotion: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    storage: {
      getItem: (key) => localStorage.getItem(key),
      setItem: (key, value) => localStorage.setItem(key, value),
    },
    createSound: createPuzzleAudio,
    runJob,
    readPosition: () => readLink(location.href),
    syncHash,
    listen(onHashChange, onPageHide) {
      window.addEventListener("hashchange", onHashChange);
      window.addEventListener("pagehide", onPageHide);
      return () => {
        window.removeEventListener("hashchange", onHashChange);
        window.removeEventListener("pagehide", onPageHide);
      };
    },
  };
}

export function browserSharing(): Sharing {
  return {
    link: (position, compact) => positionLink(location.href, position, compact),
    copy: (url) => navigator.clipboard.writeText(url),
    share:
      typeof navigator.share === "function"
        ? (url) => navigator.share({ title: "15 Puzzle", url })
        : undefined,
    async qr(url) {
      const moduleUrl = new URL("./assets/qr.js", document.baseURI).href;
      const { qrImage } = await import(moduleUrl);
      return qrImage(url);
    },
  };
}
