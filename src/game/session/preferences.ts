import type { Model } from "./contracts.ts";

const keys = {
  syncUrl: "puzzle-sync",
  compactLinks: "puzzle-compact-links",
  autoPlay: "puzzle-auto-play",
  lockLines: "puzzle-lock-lines",
  coordinates: "puzzle-coordinates",
  sound: "puzzle-sound-effects",
};

const names = Object.keys(keys) as (keyof typeof keys)[];

export function createPreferences(model: Model, storage: Pick<Storage, "getItem" | "setItem">) {
  return {
    syncUrl: false,
    compactLinks: false,
    autoPlay: true,
    lockLines: true,
    coordinates: true,
    sound: true,
    random: true,
    fixed: null as number[] | null,
    read() {
      try {
        for (const name of names) {
          const value = storage.getItem(keys[name]);
          if (value !== null) this[name] = value === "on";
        }
        const fixed = storage.getItem("puzzle-fixed-goal");
        if (fixed) {
          this.fixed = model.read(fixed);
          this.random = false;
        }
      } catch {
        /* Keep defaults when storage is unavailable. */
      }
    },
    save() {
      try {
        for (const name of names) storage.setItem(keys[name], this[name] ? "on" : "off");
        const goal = this.random ? "" : (this.fixed?.join(",") ?? "");
        storage.setItem("puzzle-fixed-goal", goal);
      } catch {
        /* The in-memory settings still work. */
      }
    },
  };
}
