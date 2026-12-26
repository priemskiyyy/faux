/** A field that points to a row somewhere else, in a schema that says so itself. */
export type LinkShape = {
  is: "link";
  key: unknown;
  to: () => unknown;
  /** The field of that row which is held here. */
  field: string;
};
