import type { Shape } from "src/types/Shape";

/** A shape that is always the same and never has anybody in it: `null`, a word, an option that has nothing in it. */
export const isNothing = (shape: Shape) => {
  if (shape.is === "list") {
    return shape.most === 0;
  }

  return shape.is === "literal";
};
