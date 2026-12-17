import type { Board, Position } from "../../data-structures/types.ts";
import { standardGoal, validatePosition } from "../../data-structures/board/position.ts";

function parameters({ board, goal }: Position) {
  return "puzzle=" + board.join() + "&goal=" + goal.join();
}

// Build a standalone link without copying unrelated parameters or editing history.
function compactParameters({ board, goal }: Position) {
  const encode = (tiles: Board) => tiles.map((tile) => tile.toString(16)).join("");
  const target = goal.join() === standardGoal.join() ? "" : "&goal=" + encode(goal);
  return "puzzle=" + encode(board) + target;
}

export function positionLink(href: string, position: Position, compact = false) {
  const url = new URL(href);
  url.hash = "";
  url.search = compact ? compactParameters(position) : parameters(position);
  return url.href;
}

export function readLink(href: string) {
  const url = new URL(href);
  const hash = new URLSearchParams(url.hash.slice(1));
  const values = hash.has("puzzle") ? hash : url.searchParams;
  if (!values.has("puzzle")) return null;
  return validatePosition(values.get("puzzle") ?? "", values.get("goal") ?? standardGoal.join());
}

export function syncHash(position: Position, enabled: boolean, compact = false) {
  const url = new URL(location.href);
  if (!enabled && !url.hash.startsWith("#puzzle=")) return;
  url.hash = enabled ? (compact ? compactParameters(position) : parameters(position)) : "";
  if (url.href === location.href) return;
  try {
    history.replaceState(history.state, "", url);
  } catch {
    /* Some embedded browsers restrict history writes. */
  }
}
