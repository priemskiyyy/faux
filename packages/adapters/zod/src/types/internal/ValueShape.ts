import type { Shape } from "@priemskiyyy/faux";

export type ValueShape = Extract<Shape, { is: "value" }>;
