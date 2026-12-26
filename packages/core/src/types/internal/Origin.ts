import type { Entity } from "src/types/internal/Entity";

/** A value that this scene made, or a part of a row, and which one it was. */
export type Origin = {
  entity: Entity;
  id: unknown;
  /** What was said by hand of a whole one, and `null` for a part. */
  said: Set<string> | null;
};
