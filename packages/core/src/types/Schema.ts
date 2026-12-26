/**
 * Any schema that says what it makes: through [Standard Schema](https://standardschema.dev), as Zod, Valibot and ArkType do, or through a `Type`, as Effect does.
 *
 * @example
 * ```ts
 * const name: Schema<string> = z.string();
 * ```
 */
export type Schema<T = unknown> =
  { Type: T } | { "~standard": { types?: { output: T } | undefined } };
