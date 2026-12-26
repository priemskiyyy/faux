import type { Hint } from "@priemskiyyy/faux";

/** How many others a sample is in. Faux itself asks for the outermost one, and says nothing of it. */
export const getDepth = (hint: Hint) => {
  if ("depth" in hint && typeof hint.depth === "number") {
    return hint.depth;
  }

  return 0;
};
