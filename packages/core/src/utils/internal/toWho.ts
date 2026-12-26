import type { Origin } from "src/types/internal/Origin";
import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";
import { keepWrap } from "src/utils/internal/keepWrap";

/** A value without what it says of others. Of each of them only the id is left, which says who it is. `around` is what this one is inside of, because some things hold themselves. */
export const toWho = (
  value: unknown,
  origins: WeakMap<object, Origin>,
  around: unknown[] = [],
): unknown => {
  if (around.includes(value)) {
    return value;
  }

  const inner = [...around, value];

  if (isList(value)) {
    return keepWrap(
      value,
      value.map((one: unknown) => toWho(one, origins, inner)),
    );
  }

  if (!isPlain(value)) {
    return value;
  }

  const origin = origins.get(value);

  if (origin !== undefined) {
    return { id: origin.id };
  }

  return keepWrap(
    value,
    Object.fromEntries(
      Object.entries(value).map(([name, one]) => [
        name,
        toWho(one, origins, inner),
      ]),
    ),
  );
};
