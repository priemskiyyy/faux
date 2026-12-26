import type { Clue } from "src/types/internal/Clue";
import type { Shape } from "src/types/Shape";
import { CLUES } from "src/utils/internal/CLUES";
import { hasRule } from "src/utils/internal/hasRule";

/** What to try when no usual try meets the rule, each on its own. */
export const listClues = (shape: Shape): Clue[][] => {
  if (!hasRule(shape)) {
    return [];
  }

  return CLUES;
};
