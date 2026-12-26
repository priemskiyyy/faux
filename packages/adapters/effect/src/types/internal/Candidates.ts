import type { Hint } from "@priemskiyyy/faux";

/** What a value might be. The schema says which of them is right. */
export type Candidates = {
  readable: (hint: Hint) => unknown[];
  smallest?: () => unknown[];
  largest?: () => unknown[];
  /** What comes right after a value, or right before it with -1. */
  near?: (value: unknown, side: 1 | -1) => unknown[];
  /** Any that fits. Where it has none, Effect makes one. */
  make?: (seed: string) => unknown;
};
