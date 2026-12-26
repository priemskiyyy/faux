import type { Base } from "src/types/internal/Base";

export const toInnerBase = (base: Base | null, value: unknown): Base | null => {
  if (base === null || value === undefined) {
    return null;
  }

  const { isFirm, isNew, turn } = base;

  return { value, knows: () => true, isFirm, isNew, turn };
};
