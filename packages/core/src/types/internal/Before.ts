/** An earlier version of a row, and the fields that were said by hand when it was made. */
export type Before = {
  value: unknown;
  said: Set<string>;
  /** The try in which a function was shown it. What was made in an earlier call is there from the first one on. */
  turn?: number;
};
