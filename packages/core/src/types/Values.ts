import type { Field } from "src/types/Field";

/**
 * Another source of values, asked before Faux writes a readable one itself. `undefined` means that it does not know this field, and what the schema refuses is not taken.
 *
 * @example
 * ```ts
 * const nice: Values = ({ name }) => (name === "city" ? "Berlin" : undefined);
 * ```
 */
export type Values = (field: Field) => unknown;
