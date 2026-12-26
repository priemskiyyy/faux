import type { Clue } from "src/types/internal/Clue";
import type { Task } from "src/types/internal/Task";
import type { ValueShape } from "src/types/internal/ValueShape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { listSteps } from "src/utils/internal/listSteps";

/** The value that a clue asks for here, and `undefined` where it says nothing. */
export const followClue = (
  shape: ValueShape,
  clue: Clue,
  { sources: all }: Pick<Task, "sources">,
): unknown => {
  const sources = all.flatMap((one) => {
    if (one.clue !== clue) {
      return [];
    }

    return [one.value];
  });

  if (clue.is === "neighbor") {
    return sources
      .flatMap((one) => listSteps(shape, one, clue.side).slice(clue.step)[0])
      .filter((one) => one !== undefined)
      .at(clue.from);
  }

  if (clue.is === "sum" || clue.is === "member") {
    return sources.filter((one) => shape.fits(one)).at(clue.from);
  }

  return assertUnreachable(clue);
};
