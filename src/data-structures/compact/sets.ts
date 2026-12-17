// Compact sets for the worker protocol and the search loop. One bit per
// member, numbered from zero. For example, {0, 2} is binary 0101.
// Callers deal in line numbers or cell numbers, never bit positions.
export function singleton(member: number) {
  return 1 << member;
}

export function include(set: number, member: number) {
  return union(set, singleton(member));
}

export function union(first: number, second: number) {
  return first | second;
}

export function contains(set: number, member: number) {
  return overlaps(set, singleton(member));
}

export function overlaps(first: number, second: number) {
  return (first & second) !== 0;
}

export function without(set: number, removed: number) {
  return set & ~removed;
}

export function includesAll(set: number, required: number) {
  return without(required, set) === 0;
}
