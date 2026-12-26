import type { Hint } from "src/types/Hint";

export type ValueShape = {
  is: "value";
  /** A text is the name that the schema library itself gives to an id. A symbol is nobody's id. */
  key: unknown;
  type: string;
  format: string | null;
  brand: string | null;
  fits: (value: unknown) => boolean;
  /** Good values to read, the best one first. The first one that fits is taken. */
  readable: (hint: Hint) => unknown[];
  /** Any value that fits, for when none of the readable ones does. */
  make: (seed: string) => unknown;
  /** What comes right after a value, or right before it with -1, the closest one first. Only a value of the library itself needs it, because Faux knows how to count up a number, a date and a text with a date in it. */
  near?: (value: unknown, side: 1 | -1) => unknown[];
  smallest: () => unknown[];
  largest: () => unknown[];
};
