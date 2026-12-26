import type { PlainObject } from "src/types/internal/PlainObject";
import type { Rule } from "src/types/internal/Rule";
import type { Wrap } from "src/types/internal/Wrap";
import type { Shape } from "src/types/Shape";

export type ObjectShape = {
  is: "object";
  key: unknown;
  fields: { name: string; isOptional: boolean; shape: Shape }[];
  /** What an open object takes under any other name. Faux puts nothing there by itself. */
  rest?: () => Shape;
  fits: Rule;
  /** For something with fields that is no plain object, such as an instance of a class. `fits` is asked about the real one. */
  wrap?: Wrap<PlainObject>;
};
