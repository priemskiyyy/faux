/** Where a value stands in a fake: `lines.0.price`. */
export type Place = {
  path: string;
  /** The names on the way, without the places in lists: `["lines", "price"]`. */
  names: string[];
  /** The places in lists on the way: `[0]`. */
  spots: number[];
  depth: number;
};
