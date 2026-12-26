export const createNumber = (seed: string) => {
  let state = 2166136261;

  for (const sign of seed) {
    state = Math.imul(state ^ (sign.codePointAt(0) ?? 0), 16777619);
  }

  return (from: number, to: number) => {
    state = Math.imul(state ^ (state >>> 15), 2246822507) + 1831565813;

    const value = (state ^ (state >>> 13)) >>> 0;

    return from + (value % (to - from + 1));
  };
};
