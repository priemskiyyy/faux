import type { Shape } from "@priemskiyyy/faux";

export const listEnds = (
  shape: Shape,
  end: "smallest" | "largest",
): unknown[] => {
  if (shape.is === "literal") {
    return [shape.value];
  }

  if (shape.is === "union") {
    return shape.of.flatMap((one) => listEnds(one, end));
  }

  if (shape.is !== "value") {
    return [];
  }

  return shape[end]().filter(shape.fits);
};
