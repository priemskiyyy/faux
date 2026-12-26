import type { Wrap } from "src/types/internal/Wrap";
import { isObject } from "src/utils/internal/isObject";
import { isPair } from "src/utils/internal/isPair";

/** An object with any names, from a list of pairs. */
export const RECORD: Wrap<"list"> = {
  kind: "record",
  close: (pairs) => {
    const entries = pairs.filter(isPair);

    return Object.fromEntries(
      entries.map(([name, one]): [string, unknown] => [String(name), one]),
    );
  },
  open: (value) => {
    if (!isObject(value) || Array.isArray(value)) {
      return null;
    }

    return Object.entries(value);
  },
};
