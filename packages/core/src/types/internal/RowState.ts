/** What a row has to be like in one of its states, so that a part of it can say the same. */
export type RowState = {
  values: Map<string, unknown[]>;
  /** Those that it may not have: nothing at all, or `null`. */
  refused: Map<string, unknown[]>;
};
