import type { PlainObject } from "src/types/internal/PlainObject";
import { isList } from "src/utils/internal/isList";

/** Makes the one that everybody knows look like another one. */
export const overwrite = (
  known: PlainObject | unknown[],
  now: PlainObject | unknown[],
) => {
  for (const name of Object.keys(known)) {
    if (!Object.hasOwn(now, name)) {
      Reflect.deleteProperty(known, name);
    }
  }

  Object.assign(known, now);

  if (isList(known)) {
    known.length = Object.keys(now).length;
  }
};
