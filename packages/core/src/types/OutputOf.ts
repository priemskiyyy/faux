/**
 * What a schema makes.
 *
 * @example
 * ```ts
 * type Order = OutputOf<typeof OrderSchema>;
 * ```
 */
export type OutputOf<S> = S extends { Type: infer T }
  ? T
  : S extends { "~standard": { types?: { output: infer T } | undefined } }
    ? T
    : never;
