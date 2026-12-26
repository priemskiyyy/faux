import type { Rule } from "src/types/internal/Rule";
import type { Wrap } from "src/types/internal/Wrap";
import type { Shape } from "src/types/Shape";

export type ListShape = {
  is: "list";
  key: unknown;
  of: Shape;
  /** What each place holds, where they differ. */
  each?: Shape[];
  least: number;
  most: number | null;
  fits: Rule;
  /** For something with items that is no list, such as a `Set`, or a `Map` of pairs. `fits` is asked about the real one. */
  wrap?: Wrap<unknown[]>;
};
