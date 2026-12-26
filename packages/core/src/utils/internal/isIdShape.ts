import type { Shape } from "src/types/Shape";
import { listLiterals } from "src/utils/internal/listLiterals";

export const isIdShape = (shape: Shape) => {
  if (shape.is === "union") {
    return listLiterals(shape) !== null;
  }

  return shape.is === "value" || shape.is === "link";
};
