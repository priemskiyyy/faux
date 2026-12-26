/** What a reader is told, so that its values can be read: `order-1`, `customer 1`. */
export type Hint = {
  /** The name of the field, or of the fake itself. */
  name: string;
  /** What holds the field: the part it stands in, or the fake. */
  owner: string;
  /** Another one for every fake and for every place in a list. */
  index: number;
  /** A whole number between these two, and the same one for the same seed. */
  number: (from: number, to: number) => number;
};
