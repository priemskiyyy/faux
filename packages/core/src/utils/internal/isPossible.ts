import type { Shape } from "src/types/Shape";

/** Nothing can be a union of nothing, such as `z.never()`. */
export const isPossible = (shape: Shape): boolean =>
  shape.is !== "union" || shape.of.some(isPossible);
