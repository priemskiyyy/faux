import type { Deep } from "src/types/Deep";
import type { Ending } from "src/types/Ending";
import type { WorkFor } from "src/types/internal/WorkFor";
import type { Every } from "src/types/Every";
import type { Chosen } from "src/types/internal/Chosen";
import type { Single } from "src/types/internal/Single";
import type { Telling } from "src/types/internal/Telling";
import type { Keys } from "src/types/Keys";
import type { Listed } from "src/types/Listed";
import type { OutputOf } from "src/types/OutputOf";
import type { Schema } from "src/types/Schema";

/**
 * Makes fakes. Say only what the test is about, and the rest is filled in and valid.
 *
 * @example
 * ```ts
 * make(Order, { status: "PAID", lines: [{ price: 5 }, {}] }).receipt.number;
 * ```
 */
export type Make = Single & {
  /** Several, each a new one. */
  many: {
    <S extends Schema>(
      schema: S,
      count: number,
      ...over: [...Deep<OutputOf<S>>[], WorkFor<S>]
    ): OutputOf<S>[];
    <S extends Schema, const Said extends object>(
      schema: S,
      count: number,
      said: Telling<OutputOf<S>, Said>,
    ): Chosen<OutputOf<S>, Said>[];
    <S extends Schema, const Said extends object>(
      schema: S,
      count: number,
      before: Deep<OutputOf<S>>,
      ...over: [...Deep<OutputOf<S>>[], Telling<OutputOf<S>, Said>]
    ): Chosen<OutputOf<S>, Said>[];
    <S extends Schema>(
      schema: S,
      count: number,
      ...over: Ending<OutputOf<S>>
    ): OutputOf<S>[];
    <S extends Schema>(
      schema: S,
      count: number,
      ...over: Deep<OutputOf<S>>[]
    ): OutputOf<S>[];
  };
  /** One for each value that a field can hold: `make.every(Order, "status").PAID`. */
  every: {
    <S extends Schema, Key extends Listed<OutputOf<S>>>(
      schema: S,
      field: Key,
      ...over: [...Deep<OutputOf<S>>[], WorkFor<S>]
    ): Every<OutputOf<S>, Key>;
    <S extends Schema, Key extends Listed<OutputOf<S>>>(
      schema: S,
      field: Key,
      ...over: Ending<OutputOf<S>>
    ): Every<OutputOf<S>, Key>;
    <S extends Schema, Key extends Listed<OutputOf<S>>>(
      schema: S,
      field: Key,
      ...over: Deep<OutputOf<S>>[]
    ): Every<OutputOf<S>, Key>;
  };
  /** The shortest lists and texts, and nothing optional. */
  smallest: Single;
  /** The longest lists and texts, and everything optional. */
  largest: Single;
  /** For each field, one that is wrong in that field only. None of them is in `made`. */
  broken: {
    <S extends Schema>(
      schema: S,
      ...over: [...Deep<OutputOf<S>>[], WorkFor<S>]
    ): { [Key in Keys<OutputOf<S>>]?: unknown };
    <S extends Schema>(
      schema: S,
      ...over: Ending<OutputOf<S>>
    ): { [Key in Keys<OutputOf<S>>]?: unknown };
    <S extends Schema>(
      schema: S,
      ...over: Deep<OutputOf<S>>[]
    ): { [Key in Keys<OutputOf<S>>]?: unknown };
  };
};
