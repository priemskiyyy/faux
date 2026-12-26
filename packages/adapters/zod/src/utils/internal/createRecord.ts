import type { Wrap } from "src/types/internal/Wrap";
import { isPair } from "src/utils/internal/isPair";
import { isRecord } from "src/utils/internal/isRecord";

/** An object with any names, from a list of pairs. Where its names have to be numbers, they are texts in the object only. */
export const createRecord = (isNumber: boolean): Wrap<"list"> => ({
  kind: "record",
  close: (pairs) => {
    const entries = pairs.filter(isPair);

    return Object.fromEntries(
      entries.map(([name, one]): [string, unknown] => [String(name), one]),
    );
  },
  open: (value) => {
    if (!isRecord(value)) {
      return null;
    }

    return Object.entries(value).map(([name, one]) => [
      isNumber ? Number.parseFloat(name) : name,
      one,
    ]);
  },
});
