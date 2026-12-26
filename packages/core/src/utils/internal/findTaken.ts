import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";

/** What an object takes under a name: a field, or anything where it is open. */
export const findTaken = (shape: Shape, name: string): Shape[] => {
  if (shape.is === "union") {
    return shape.of.flatMap((one) => findTaken(one, name));
  }

  const fields = findFields(shape, name);

  if (fields.length > 0 || shape.is !== "object" || shape.rest === undefined) {
    return fields;
  }

  return [shape.rest()];
};
