import { Option } from "effect";
import type { Wrap } from "src/types/internal/Wrap";

/** The other half of an option, from an empty list. */
export const NONE: Wrap<"list"> = {
  kind: "none",
  close: () => Option.none(),
  open: (value) => {
    if (Option.isOption(value) && Option.isNone(value)) {
      return [];
    }

    return null;
  },
};
