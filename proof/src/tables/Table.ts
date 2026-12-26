export type Column =
  | { is: "text" }
  /** Holds a field of a row somewhere else, and says so itself. */
  | { is: "owner"; of: () => Table; field: string; isOptional: boolean };

/** A schema library of its own, as small as one can be. It stands in for those whose schemas say whom a field belongs to. */
export type Table = {
  /** What it makes. Only its type is read. */
  Type: unknown;
  table: { name: string; columns: Record<string, Column> };
};
