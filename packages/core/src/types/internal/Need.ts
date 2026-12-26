import type { Entity } from "src/types/internal/Entity";

/** A row that has to be there before another one can point to it. */
export type Need = { entity: Entity; id: unknown };
