/** The members of a union in which the field holds this value, or all of them where nothing tells them apart. */
export type Branch<T, Key extends string, Value> = [
  Extract<T, { [Field in Key]: Value }>,
] extends [never]
  ? T
  : Extract<T, { [Field in Key]: Value }>;
