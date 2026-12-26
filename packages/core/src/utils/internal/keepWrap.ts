import { WRAPS } from "src/utils/internal/WRAPS";

/** A changed copy is still an instance of the same class. */
export const keepWrap = <Copy extends object>(from: object, copy: Copy) => {
  const shape = WRAPS.get(from);

  if (shape !== undefined) {
    WRAPS.set(copy, shape);
  }

  return copy;
};
