import type { Shape } from "src/types/Shape";

/**
 * Teaches Faux one schema library. `testReader` in `@priemskiyyy/faux/testing` proves a new one.
 *
 * @example
 * ```ts
 * new Faux({ read: [zod(), effect()], from: schemas });
 * ```
 */
export type Reader = {
  /** Whether this is a schema of this library. */
  reads: (value: unknown) => boolean;
  /** The name that the schema has in itself, if it has one. */
  name: (schema: unknown) => string | null;
  shape: (schema: unknown) => Shape;
  /** What is wrong with a value, or `null` when it is right. This has the last word over every fake. */
  problem: (schema: unknown, value: unknown) => string | null;
};
