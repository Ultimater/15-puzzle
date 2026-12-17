// A rule replaces a local blank path with a shorter path or an equal-length
// earlier one. Both paths make exactly the same permutation, independently
// of tile labels. A shortlex-first shortest path cannot contain a losing word.
// The search keeps one table offset per depth. Adding the direction
// gives the next offset, or -1 when the new suffix is redundant.
function newPrefix() {
  return { next: [0, 0, 0, 0], fallback: 0, cut: false };
}

type Prefix = ReturnType<typeof newPrefix>;
export function buildTable(ruleWords: string[]) {
  const states = [newPrefix()];
  for (const word of ruleWords) addRule(states, word);
  connectSuffixes(states);
  return flatten(states);
}

function addRule(states: Prefix[], word: string) {
  let current = 0;
  for (const letter of word) {
    const direction = "URDL".indexOf(letter);
    const next = states[current].next;
    if (!next[direction]) {
      next[direction] = states.length;
      states.push(newPrefix());
    }
    current = next[direction];
  }
  states[current].cut = true;
}

// A missing branch continues at the longest suffix that is also a prefix.
function connectSuffixes(states: Prefix[]) {
  const queue = states[0].next.filter(Boolean);
  for (let i = 0; i < queue.length; i++) {
    const state = states[queue[i]],
      fallback = states[state.fallback].next;
    for (let d = 0; d < 4; d++) {
      const next = state.next[d];
      if (!next) {
        state.next[d] = fallback[d];
        continue;
      }
      states[next].fallback = fallback[d];
      states[next].cut = states[next].cut || states[fallback[d]].cut;
      queue.push(next);
    }
  }
}

function flatten(states: Prefix[]) {
  const code = new Int16Array(states.length * 4);
  for (let i = 0; i < states.length; i++)
    for (let d = 0; d < 4; d++) {
      const next = states[i].next[d];
      code[i * 4 + d] = states[next].cut ? -1 : next * 4;
    }

  return code;
}
