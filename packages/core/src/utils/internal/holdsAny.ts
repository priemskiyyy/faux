import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";

/** `seen` is what was gone through already, because some things hold themselves. */
export const holdsAny = (
  value: unknown,
  some: unknown[],
  seen = new Set<unknown>(),
): boolean => {
  if (!isPlain(value) && !isList(value)) {
    return some.includes(value);
  }

  if (seen.has(value)) {
    return false;
  }

  seen.add(value);

  return Object.values(value).some((one) => holdsAny(one, some, seen));
};
