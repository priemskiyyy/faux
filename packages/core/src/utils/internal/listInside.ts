import type { Shape } from "src/types/Shape";

/** What may stand where this stands: each member of a union, and what is in an option or in another thing around one. */
export const listInside = (shape: Shape): Shape[] => {
  if (shape.is === "union") {
    return shape.of;
  }

  if (shape.is === "list" && shape.wrap !== undefined && shape.most === 1) {
    return [shape.of];
  }

  return [];
};
