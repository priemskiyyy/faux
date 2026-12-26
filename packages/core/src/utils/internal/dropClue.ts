import type { Clue } from "src/types/internal/Clue";

/** Whether no value can follow the one where none could follow the other. */
const isAsVain = (one: Clue, first: Clue) => {
  if (one.is !== first.is) {
    return false;
  }

  if (one.is === "neighbor" && first.is === "neighbor") {
    return one.side === first.side && looksFurther(one, first);
  }

  return looksFurther(one, first);
};

/** The second one had nothing to follow, and the first one may have. */
const looksFurther = (one: Clue, first: Clue) =>
  first.from <= 0 || one.from >= first.from;

/** What is left once a try with clues was in vain. Where no value could follow the only one, none can follow one like it that looks further. */
export const dropClue = (tries: Clue[][], wasFollowed: boolean) => {
  const [first = [], ...others] = tries;
  const [clue, ...more] = first;

  if (clue === undefined || more.length > 0 || wasFollowed) {
    return others;
  }

  return others.filter((clues) => !clues.some((one) => isAsVain(one, clue)));
};
