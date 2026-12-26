import type { Shape } from "@priemskiyyy/faux";

export type ObjectShape = Extract<Shape, { is: "object" }>;
