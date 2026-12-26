import type { Shape } from "src/types/Shape";

export type UnionShape = {
  is: "union";
  key: unknown;
  /** Empty for something that cannot exist, such as `z.never()`. */
  of: Shape[];
};
