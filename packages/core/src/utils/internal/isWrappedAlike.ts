import { hasParts } from "src/utils/internal/hasParts";
import { WRAPS } from "src/utils/internal/WRAPS";

/** Whether two that have the same in them also become the same: a set of instances, and not one of plain objects. `around` is what is compared already, because some things hold themselves. */
export const isWrappedAlike = (
  left: unknown,
  right: unknown,
  around: unknown[] = [],
): boolean => {
  if (left === right || !hasParts(left) || !hasParts(right)) {
    return true;
  }

  if (around.includes(left)) {
    return true;
  }

  return (
    WRAPS.get(left)?.wrap?.kind === WRAPS.get(right)?.wrap?.kind &&
    Object.entries(left).every(([name, one]) =>
      isWrappedAlike(one, Reflect.get(right, name), [...around, left]),
    )
  );
};
