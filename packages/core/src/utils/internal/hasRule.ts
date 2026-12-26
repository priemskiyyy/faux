import type { Shape } from "src/types/Shape";

/** Whether it has a rule over all of its parts, so that it is tried by itself. */
export const hasRule = (shape: Shape) => {
  if (shape.is !== "object" && shape.is !== "list") {
    return false;
  }

  return shape.fits !== null;
};
