import type { Shape } from "src/types/Shape";

export const omitLiteral = (shape: Shape, value: unknown): Shape => {
  if (shape.is !== "union") {
    return shape;
  }

  const of = shape.of.flatMap((one) => {
    if (one.is === "literal" && one.value === value) {
      return [];
    }

    return [omitLiteral(one, value)];
  });

  return { key: shape.key, is: "union", of };
};
