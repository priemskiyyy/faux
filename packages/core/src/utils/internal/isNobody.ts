import type { Shape } from "src/types/Shape";
import { isList } from "src/utils/internal/isList";
import { isNothing } from "src/utils/internal/isNothing";

/** Whether this is what a field says when nobody is there. */
export const isNobody = (shape: Shape, value: unknown): boolean => {
  if (shape.is === "union") {
    return shape.of.some((one) => isNobody(one, value));
  }

  if (shape.is === "literal") {
    return Object.is(shape.value, value);
  }

  return isNothing(shape) && isList(value) && value.length === 0;
};
