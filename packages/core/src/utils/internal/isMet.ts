import type { Shape } from "src/types/Shape";
import { close } from "src/utils/internal/close";

/** Whether the rule of a part takes it. Where there is none, everything is right. */
export const isMet = (shape: Shape, value: unknown) => {
  if (shape.is !== "object" && shape.is !== "list") {
    return true;
  }

  return shape.fits === null || shape.fits(close(shape, value));
};
