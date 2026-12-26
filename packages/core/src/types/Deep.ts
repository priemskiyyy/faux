import type { Primitive } from "src/types/internal/Primitive";
import type { Whole } from "src/types/internal/Whole";

/**
 * What you can say of a fake: any part of it, as deep as you like. The rest is filled up.
 *
 * @example
 * ```ts
 * const paid: Deep<Order> = { status: "PAID", lines: [{ price: 5 }, {}] };
 * ```
 */
export type Deep<T> = T extends Primitive | Whole
  ? T
  : T extends Iterable<unknown> & { length: number }
    ? DeepList<T>
    : T extends object
      ? { [Key in keyof T]?: Deep<T[Key]> | undefined }
      : T;

/** A list stays a list, a pair stays a pair, and a readonly one takes both. An ordinary list goes first, because it may hold itself, as JSON does, and TypeScript only waits with those. */
type DeepList<T> = T extends unknown[]
  ? number extends T["length"]
    ? Deep<T[number]>[]
    : { [Index in keyof T]: Deep<T[Index]> }
  : { [Index in keyof T]: Deep<T[Index]> };
