import type { Shape } from "@priemskiyyy/faux";

export type ListShape = Extract<Shape, { is: "list" }>;
