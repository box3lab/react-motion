export function clampIndex(i: number, length: number) {
  return Math.max(0, Math.min(i, length - 1));
}

export function normalizeIndexes(length: number, indexes?: number[]) {
  if (!length) {
    return [] as number[];
  }
  if (!indexes || indexes.length === 0) {
    return Array.from({ length }, (_, i) => i);
  }
  const uniq = new Set<number>();
  indexes.forEach((i) => {
    uniq.add(clampIndex(i, length));
  });
  return [...uniq];
}
