/** What a source of values such as Faker is told about the field it is asked for. */
export type Field = {
  /** The name of the fake: `customer`. */
  fake: string;
  name: string;
  /** Where the field stands, without places in lists: `lines.product`. */
  path: string;
  type: string;
  format: string | null;
  brand: string | null;
  /** The same field of the same fake has the same seed, on every run. */
  seed: number;
  index: number;
};
