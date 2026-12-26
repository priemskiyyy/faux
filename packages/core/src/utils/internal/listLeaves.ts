import { isPlain } from "src/utils/internal/isPlain";

/** Every single value in something that was said. What is in a list is one of many, so nothing follows from it. `seen` is what was gone through already, because some things hold themselves. */
export const listLeaves = (
  value: unknown,
  seen = new Set<unknown>(),
): unknown[] => {
  if (seen.has(value) || value === undefined || Array.isArray(value)) {
    return [];
  }

  if (!isPlain(value)) {
    return [value];
  }

  seen.add(value);

  return Object.values(value).flatMap((one) => listLeaves(one, seen));
};
