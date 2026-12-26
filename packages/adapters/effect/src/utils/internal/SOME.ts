import { Option } from "effect";
import type { Wrap } from "src/types/internal/Wrap";

/** An option with something in it, from a list of one. */
export const SOME: Wrap<"list"> = {
  kind: "some",
  close: ([one]) => Option.some(one),
  open: (value) => {
    if (Option.isOption(value) && Option.isSome(value)) {
      return [value.value];
    }

    return null;
  },
};
