import type { Need } from "src/types/internal/Need";

/** What came out before any rule asked for something else, and whom it belonged to. */
export type First = {
  value: unknown;
  needs: Need[];
  /** The fields that it got to before it was given up, and `null` for all of them. */
  done: Set<string> | null;
};
