import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";

/** The id of something that has one, whichever member of a union it is. */
export const findId = (shape: Shape): Shape | null => {
  if (shape.is === "union" && shape.of.some((one) => findId(one) === null)) {
    return null;
  }

  return findFields(shape, "id").at(0) ?? null;
};
