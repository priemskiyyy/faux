import type { Shape } from "src/types/Shape";
import { hasRule } from "src/utils/internal/hasRule";
import { listLiterals } from "src/utils/internal/listLiterals";
import { TRIES } from "src/utils/internal/TRIES";

/** Often enough to go through the values of each enum in it. */
export const countTries = (shape: Shape) => {
  if (!hasRule(shape)) {
    return 1;
  }

  if (shape.is !== "object") {
    return TRIES;
  }

  const counts = shape.fields.map(
    (field) => listLiterals(field.shape)?.length ?? 0,
  );

  return Math.max(TRIES, ...counts.map((count) => count + 1));
};
