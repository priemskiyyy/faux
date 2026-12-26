import type { Answer } from "src/types/internal/Answer";
import type { Shape } from "src/types/Shape";
import { getField } from "src/utils/internal/getField";
import { isMet } from "src/utils/internal/isMet";
import { isPlain } from "src/utils/internal/isPlain";
import { isSame } from "src/utils/internal/isSame";

/** Whether a function was shown what the rule refuses, and something else is there in the end. What it says itself does not count. */
export const wasShownWrong = (
  shape: Shape,
  { shown, said }: Answer,
  value: unknown,
) => {
  if (!isPlain(shown) || !isPlain(value) || isMet(shape, shown)) {
    return false;
  }

  return Object.keys(shown).some((name) => {
    const isSaid = getField(said, name) !== undefined;

    return !isSaid && !isSame(shown[name], value[name]);
  });
};
