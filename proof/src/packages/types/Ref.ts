export type Ref = {
  /** Where the ids are, with a `*` for each one of a list. */
  path: string[];
  /** The name that `explain` has for it. */
  field: string;
  to: string;
  /** Whether what is there is all of the other one. */
  isRow: boolean;
};
