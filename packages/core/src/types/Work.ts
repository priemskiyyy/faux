import type { Deep } from "src/types/Deep";
import type { Tools } from "src/types/Tools";

/**
 * Changes that depend on what was made.
 *
 * @example
 * ```ts
 * make(Order, ({ total }) => ({ note: `${total} euros` }));
 * ```
 */
export type Work<T> = (made: T, tools: Tools) => Deep<T>;
