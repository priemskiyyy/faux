import type { First } from "src/types/internal/First";

/** What came out of one try, before the schema has seen it as a whole. */
export type Draft = {
  id: unknown;
  value: unknown;
  /** The fields that somebody said by hand. */
  said: Set<string>;
  /** The first value of all, if a rule did not take it. */
  first: First | null;
};
