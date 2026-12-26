/** The members of a union of texts, and nothing for `string`. */
export type Literal<T> = T extends string
  ? string extends T
    ? never
    : T
  : never;
