import type { OutputOf } from "src/types/OutputOf";
import type { Row } from "src/types/Row";
import type { Schema } from "src/types/Schema";

/**
 * All of a kind that this scene made, also those that others needed, each in its newest version.
 *
 * @example
 * ```ts
 * make(Order);
 * made(Customer); // the one who ordered
 * ```
 */
export type Made = {
  <S extends Schema>(schema: S): OutputOf<S>[];
  /** Everything that has an id. What others belong to comes first, so a database takes it in this order. */
  all: () => Row[];
};
