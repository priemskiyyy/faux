import type { Shape } from "@priemskiyyy/faux";

/** How Faux makes the real thing from a list, or from fields, and gets them back. */
export type Wrap<Is extends "list" | "object"> = NonNullable<
  Extract<Shape, { is: Is }>["wrap"]
>;
