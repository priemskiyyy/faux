import type { Origin } from "src/types/internal/Origin";
import type { PlainObject } from "src/types/internal/PlainObject";
import { isIdentity } from "src/utils/internal/isIdentity";
import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";
import { keepWrap } from "src/utils/internal/keepWrap";

/** What was said by hand, and with it the ids of those who were made from it and shown to a function. When they are made again, it is them and nobody else. */
export const nameShown = (
  said: unknown,
  shown: unknown,
  origins: WeakMap<object, Origin>,
): unknown => {
  // What went in as it is needs no name, and may hold itself.
  if (said === shown) {
    return said;
  }

  if (isList(said) && isList(shown)) {
    return keepWrap(
      said,
      said.map((one, at) => nameShown(one, shown[at], origins)),
    );
  }

  if (!isPlain(said) || !isPlain(shown) || origins.has(said)) {
    return said;
  }

  const named: PlainObject = keepWrap(
    said,
    Object.fromEntries(
      Object.entries(said).map(([name, one]) => [
        name,
        nameShown(one, shown[name], origins),
      ]),
    ),
  );

  if (said["id"] !== undefined || !isIdentity(shown["id"])) {
    return named;
  }

  return keepWrap(said, { ...named, id: shown["id"] });
};
