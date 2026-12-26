import type { Shape } from "src/types/Shape";

export const listLiterals = (shape: Shape): unknown[] | null => {
  if (shape.is === "literal") {
    return [shape.value];
  }

  if (shape.is !== "union") {
    return null;
  }

  const each = shape.of.map(listLiterals);

  const literals = each.flatMap((some) => some ?? []);

  if (literals.length === 0 || each.includes(null)) {
    return null;
  }

  return [...new Set(literals)];
};
