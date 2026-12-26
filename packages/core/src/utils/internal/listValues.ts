import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";

const getTexts = (shape: Shape): string[] => {
  if (shape.is === "union") {
    return shape.of.flatMap(getTexts);
  }

  if (shape.is === "literal" && typeof shape.value === "string") {
    return [shape.value];
  }

  return [];
};

/** Every text that a field can hold, in the order in which the schema has them. */
export const listValues = (shape: Shape, field: string) => [
  ...new Set(findFields(shape, field).flatMap(getTexts)),
];
