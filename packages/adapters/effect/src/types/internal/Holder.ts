import type { Wrap } from "src/types/internal/Wrap";

export type Holder = {
  wrap: Wrap<"list">;
  /** One thing, one or none, any number of them, or a value for each key. */
  holds: "one" | "maybe" | "many" | "pairs";
};
