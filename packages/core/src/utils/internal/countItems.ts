import type { ListShape } from "src/types/internal/ListShape";
import type { Mode } from "src/types/internal/Mode";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** How many `largest` puts into a list, and into a list inside of a list. Below that it is one. */
const MANY = [50, 5];
/** After so many tries, a list in `smallest` grows and one in `largest` shrinks, because a rule may ask for it. */
const PATIENCE = 3;
const NEAR = 8;
const SLOWER = 4;

type Options = {
  shape: ListShape;
  mode: Mode;
  nesting: number;
  turn: number;
  number: (from: number, to: number) => number;
};

export const countItems = ({ shape, mode, nesting, turn, number }: Options) => {
  const { least } = shape;
  const most = shape.most ?? Infinity;
  // A list inside of a list grows slower, because it is there many times.
  const late = Math.floor(Math.max(0, turn - PATIENCE) / SLOWER ** nesting);

  // A rule may ask for any number, so from here on every other try is a guess. It stays near the least, because a list of three that are all different is rarely a long one.
  if (late > 0 && turn % 2 === 1) {
    return Math.min(most, number(least, least + (late % NEAR)));
  }

  if (mode === "smallest") {
    return Math.min(most, least + late);
  }

  if (mode === "largest") {
    const many = Math.floor((MANY[nesting] ?? 1) / 2 ** late);

    return Math.min(most, Math.max(least, many, 1));
  }

  if (mode === "usual") {
    return Math.min(most, Math.max(least, number(1, 3 + late)));
  }

  return assertUnreachable(mode);
};
