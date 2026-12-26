import type { Clue } from "src/types/internal/Clue";

/** A value that is there already, and the clue that it can be of use for. */
export type Source = { clue: Clue; value: unknown };
