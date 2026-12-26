import type { Entity } from "src/types/internal/Entity";
import type { Mode } from "src/types/internal/Mode";

export type Attempt = {
  entity: Entity;
  /** 1 for the first of its kind in this scene. */
  index: number;
  mode: Mode;
  /** The same for every try, so that everything in this fake depends on nothing else. */
  seed: string;
  turn: number;
};
