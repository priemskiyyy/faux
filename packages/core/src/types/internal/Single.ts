import type { Deep } from "src/types/Deep";
import type { Ending } from "src/types/Ending";
import type { WorkFor } from "src/types/internal/WorkFor";
import type { Chosen } from "src/types/internal/Chosen";
import type { Telling } from "src/types/internal/Telling";
import type { OutputOf } from "src/types/OutputOf";
import type { Schema } from "src/types/Schema";

/** Makes one fake. The signature with plain changes stands last, because TypeScript shows the error of the last one, and that one names every right value. */
export type Single = {
  <S extends Schema>(
    schema: S,
    ...over: [...Deep<OutputOf<S>>[], WorkFor<S>]
  ): OutputOf<S>;
  <S extends Schema, const Said extends object>(
    schema: S,
    said: Telling<OutputOf<S>, Said>,
  ): Chosen<OutputOf<S>, Said>;
  <S extends Schema, const Said extends object>(
    schema: S,
    before: Deep<OutputOf<S>>,
    ...over: [...Deep<OutputOf<S>>[], Telling<OutputOf<S>, Said>]
  ): Chosen<OutputOf<S>, Said>;
  <S extends Schema>(schema: S, ...over: Ending<OutputOf<S>>): OutputOf<S>;
  <S extends Schema>(schema: S, ...over: Deep<OutputOf<S>>[]): OutputOf<S>;
};
