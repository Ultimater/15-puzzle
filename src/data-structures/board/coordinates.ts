export function rowOf(cell: number) {
  return Math.floor(cell / 4);
}

export function columnOf(cell: number) {
  return cell % 4;
}
