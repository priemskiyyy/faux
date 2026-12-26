import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { Shape } from "src/types/Shape";

export const listObjects = (shape: Shape): ObjectShape[] => {
  if (shape.is === "union") {
    return shape.of.flatMap(listObjects);
  }

  if (shape.is === "object") {
    return [shape];
  }

  return [];
};
