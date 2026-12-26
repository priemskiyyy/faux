import type { PlainObject } from "src/types/internal/PlainObject";
import { isList } from "src/utils/internal/isList";

/** The same with something else in it, or the very same where nothing in it is another one. */
export const mapParts = (
  value: PlainObject | unknown[],
  change: (part: unknown, name: string | number) => unknown,
): PlainObject | unknown[] => {
  if (isList(value)) {
    const items = value.map((one, at) => change(one, at));

    if (items.every((one, at) => Object.is(one, value[at]))) {
      return value;
    }

    return items;
  }

  const entries = Object.entries(value).map(
    ([name, one]): [string, unknown] => [name, change(one, name)],
  );

  if (entries.every(([name, one]) => Object.is(one, value[name]))) {
    return value;
  }

  return Object.fromEntries(entries);
};
