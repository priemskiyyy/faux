import type { Mode } from "src/types/internal/Mode";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

/** After this many tries, something optional may be there in `smallest` and may be missing in `largest`, because a rule may ask for it. */
const PATIENCE = 2;

type Options = {
  mode: Mode;
  turn: number;
  number: (from: number, to: number) => number;
};

export const isLeftOut = ({ mode, turn, number }: Options) => {
  if (mode === "usual") {
    return number(0, 1) === 0;
  }

  if (mode === "smallest") {
    return turn < PATIENCE || number(0, 2) > 0;
  }

  if (mode === "largest") {
    return turn >= PATIENCE && number(0, 1) === 0;
  }

  return assertUnreachable(mode);
};
