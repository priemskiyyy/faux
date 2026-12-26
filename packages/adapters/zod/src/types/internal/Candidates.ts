import type { Hint } from "@priemskiyyy/faux";

/** What a kind of value looks like. The schema decides which of them it takes. */
export type Candidates = {
  readable: (hint: Hint) => unknown[];
  smallest?: () => unknown[];
  largest?: () => unknown[];
  /** Any that fits, for when none of the readable ones does. */
  make?: (seed: string) => unknown;
  /** What the schema takes, where Zod cannot be asked for it. */
  fits?: (value: unknown) => boolean;
};
