import type { Entity } from "src/types/internal/Entity";
import type { Need } from "src/types/internal/Need";

export type Entry = {
  entity: Entity;
  /** `undefined` for what has no id, so nothing can take its place. */
  id: unknown;
  value: unknown;
  needs: Need[];
  /** The fields that somebody said by hand. What is worked out leaves them alone, also later. */
  said: Set<string>;
};
