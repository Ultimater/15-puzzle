// A projected board has five base-16 digits. The units digit is the
// blank. The next four are the target tile positions, in goal order.
// This gives the queue a direct array index without storing board copies.
const cells = 16;
export const possibleKeys = cells ** 5;
export function blankOf(key: number) {
  return key % cells;
}

export function tilePattern(key: number) {
  return Math.floor(key / cells);
}

export function patternFor(positions: number[]) {
  return positions.reduceRight((pattern, cell) => pattern * cells + cell, 0);
}

export function stateKey(blank: number, positions: number[]) {
  return patternFor(positions) * cells + blank;
}

export function slideTrackedTile(key: number, destination: number) {
  const blank = blankOf(key);
  const movedBlank = key - blank + destination;
  for (let place = cells; place < possibleKeys; place *= cells) {
    const position = Math.floor(key / place) % cells;
    if (position === destination) return movedBlank + (blank - destination) * place;
  }
  return movedBlank;
}
