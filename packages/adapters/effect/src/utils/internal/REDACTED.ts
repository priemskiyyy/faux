import { Redacted } from "effect";
import type { Wrap } from "src/types/internal/Wrap";

/** Something that nobody shall print, from a list of one. */
export const REDACTED: Wrap<"list"> = {
  kind: "redacted",
  close: ([one]) => Redacted.make(one),
  open: (value) => {
    if (!Redacted.isRedacted(value)) {
      return null;
    }

    return [Redacted.value(value)];
  },
};
