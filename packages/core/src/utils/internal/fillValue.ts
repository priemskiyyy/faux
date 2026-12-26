import type { Hint } from "src/types/Hint";
import type { Attempt } from "src/types/internal/Attempt";
import type { Mode } from "src/types/internal/Mode";
import type { Place } from "src/types/internal/Place";
import type { ValueShape } from "src/types/internal/ValueShape";
import type { Values } from "src/types/Values";
import { countAt } from "src/utils/internal/countAt";
import { createNumber } from "src/utils/internal/createNumber";
import { hash } from "src/utils/internal/hash";
import { isSame } from "src/utils/internal/isSame";

type Options = {
  shape: ValueShape;
  place: Place;
  attempt: Attempt;
  mode: Mode;
  seed: string;
  turn: number;
  values: Values[];
  /** What `about` says that a good one looks like. */
  ask: () => unknown;
  /** What a rule may ask for here, where nothing else has met it. */
  wanted: unknown;
  /** What goes before a guess, where a rule may ask for the same again. */
  near: unknown[];
  /** What is in the same set already. */
  taken: unknown[];
};

/** How far apart the values of two fields can be, after the first try. */
const APART = 99;
/** So many guesses for something that is not there yet. */
const GUESSES = 25;

/** A single value: candidates before chance, and the first one that the schema takes. `undefined` when it takes none. In a set, one that is there already comes last. */
export const fillValue = ({
  shape,
  place,
  attempt: { entity, index },
  mode,
  seed,
  turn,
  values,
  ask,
  wanted,
  near,
  taken,
}: Options): unknown => {
  const name = place.names.at(-1) ?? entity.name;
  const path = place.names.join(".");

  const hint: Hint = {
    name,
    owner: place.names.at(-2) ?? entity.name,
    index: countAt({
      index,
      place,
      turn,
      apart: turn === 0 ? 0 : createNumber(`${seed}/apart`)(1, APART),
    }),
    number: createNumber(seed),
  };

  const listCandidates = function* () {
    if (wanted !== undefined) {
      yield ask();
      yield wanted;
    }

    if (mode === "smallest") {
      yield* shape.smallest();
    }

    if (mode === "largest") {
      yield* shape.largest();
    }

    yield ask();
    yield* near;

    for (const one of values) {
      yield one({
        fake: entity.name,
        name,
        path,
        type: shape.type,
        format: shape.format,
        brand: shape.brand,
        seed: hash(seed) >>> 1,
        index,
      });
    }

    yield* shape.readable(hint);
    yield shape.make(seed);

    if (taken.length === 0) {
      return;
    }

    for (let guess = 1; guess <= GUESSES; guess += 1) {
      yield shape.make(`${seed}/${guess}`);
    }
  };

  let known: unknown;

  for (const one of listCandidates()) {
    if (one === undefined || !shape.fits(one)) {
      continue;
    }

    if (!taken.some((other) => isSame(other, one))) {
      return one;
    }

    known = known ?? one;
  }

  return known;
};
