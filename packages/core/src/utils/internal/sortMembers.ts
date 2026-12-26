import type { Mode } from "src/types/internal/Mode";
import type { Shape } from "src/types/Shape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { isNothing } from "src/utils/internal/isNothing";
import { rotate } from "src/utils/internal/rotate";

type Options = {
  mode: Mode;
  turn: number;
  number: (from: number, to: number) => number;
  /** Another number for every try. */
  again: (from: number, to: number) => number;
};

/** `null` is smaller than anything else, also than a word or a list that is always empty. */
const getSize = (shape: Shape) => {
  if (shape.is === "literal" && (shape.value ?? null) === null) {
    return 0;
  }

  if (isNothing(shape)) {
    return 1;
  }

  if (shape.is === "object") {
    return shape.fields.length + 2;
  }

  return 2;
};

const sortFor = (
  members: Shape[],
  { mode, number }: Pick<Options, "mode" | "number">,
) => {
  if (mode === "smallest") {
    return [...members].sort((a, b) => getSize(a) - getSize(b));
  }

  if (mode === "largest") {
    return [...members].sort((a, b) => getSize(b) - getSize(a));
  }

  if (mode === "usual") {
    return rotate(members, number(0, members.length - 1));
  }

  return assertUnreachable(mode);
};

/** The members of a union, the one to take first and then those to take when nobody knows a value for it. Each try starts with the next one, so a rule that wants the last of forty finds it. After one round it is chance, because two that go on in step never meet in every way. */
export const sortMembers = (
  members: Shape[],
  { turn, again, ...options }: Options,
) => {
  const sorted = sortFor(members, options);

  if (turn < members.length) {
    return rotate(sorted, turn);
  }

  return rotate(sorted, again(0, members.length - 1));
};
