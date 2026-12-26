import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";
import { isPlain } from "src/utils/internal/isPlain";

/** The names of all that is there and is no field. */
export const listOthers = (shape: Shape, value: unknown) => {
  if (!isPlain(value)) {
    return [];
  }

  return Object.keys(value).filter(
    (name) => findFields(shape, name).length === 0,
  );
};
