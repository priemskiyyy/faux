export const pick = <One>(all: One[], which: number | null) => {
  if (which === null) {
    return null;
  }

  return all[which % Math.max(1, all.length)] ?? null;
};
