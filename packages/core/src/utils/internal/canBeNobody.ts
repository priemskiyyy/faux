import type { Shape } from "src/types/Shape";
import { isNothing } from "src/utils/internal/isNothing";

/** Whether a field can say that nobody is there, with `null`, an empty option, or a word such as "unassigned". */
export const canBeNobody = (shape: Shape): boolean => {
  if (shape.is === "union") {
    return shape.of.some(canBeNobody);
  }

  return isNothing(shape);
};
