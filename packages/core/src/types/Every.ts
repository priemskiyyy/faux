import type { At } from "src/types/At";
import type { Branch } from "src/types/internal/Branch";
import type { Literal } from "src/types/internal/Literal";

/**
 * One for each value that a field can hold, each with what only it has.
 *
 * @example
 * ```ts
 * const { PAID }: Every<Order, "status"> = make.every(Order, "status");
 *
 * PAID.receipt.number;
 * ```
 */
export type Every<T, Key extends string> = {
  [Value in Literal<At<T, Key>>]: Branch<T, Key, Value>;
};
