import type { Shape } from "@priemskiyyy/faux";
import { isPair } from "src/utils/internal/isPair";
import { wrapList } from "src/utils/internal/wrapList";

/** Two that belong together, so nothing has to be made of them. */
const PAIR = wrapList({
  kind: "pair",
  close: (pair) => pair,
  isReal: isPair,
});

/** A key and what stands there, for something with any number of them. */
export const createPairs = (name: Shape, value: Shape): Shape => ({
  key: {},
  is: "list",
  each: [name, value],
  of: { key: {}, is: "union", of: [] },
  least: 2,
  most: 2,
  fits: null,
  wrap: PAIR,
});
