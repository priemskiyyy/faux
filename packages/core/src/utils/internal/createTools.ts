import type { Tools } from "src/types/Tools";
import { FauxError } from "src/utils/FauxError";
import { createNumber } from "src/utils/internal/createNumber";

/** What a function of the user is given. Each one has a seed of its own, so one more function changes none of the others. */
export const createTools = (seed: string, index: number): Tools => {
  const number = createNumber(seed);

  return {
    index,
    number,
    pick: (some) => {
      const at = number(0, some.length - 1);

      // The one that is picked may be `undefined`, and that is no empty list.
      const picked = Array.from(some).slice(at)[Symbol.iterator]().next();

      if (picked.done === true) {
        throw new FauxError({
          code: "NOTHING_TO_PICK",
          message: "`pick` was given an empty list. Make some first.",
        });
      }

      return picked.value;
    },
  };
};
