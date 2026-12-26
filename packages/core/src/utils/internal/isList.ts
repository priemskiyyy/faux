/** What `Array.isArray` says, without an `any` inside. */
export const isList = (value: unknown): value is unknown[] =>
  Array.isArray(value);
