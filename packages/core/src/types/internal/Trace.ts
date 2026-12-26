import type { Entity } from "src/types/internal/Entity";

/** Whose an id is, and how Faux knows. */
export type Trace = { owner: Entity | null; because: string };
