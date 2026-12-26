import type { Clue } from "src/types/internal/Clue";
import type { Task } from "src/types/internal/Task";

/** Late enough that the smallest and the largest one give way. */
const LATE = 11;

/** A try that follows clues. It starts from the very first one, so that one more field changes no other. Later on it starts from others, because the first one may be wrong in something else, too. */
export const toClueTry = (task: Task, clues: Clue[]): Task => {
  const { turn, salt, loops } = task;

  if (turn === 0) {
    return { ...task, clues };
  }

  return {
    ...task,
    clues,
    turn: LATE + turn,
    rule: { loops, turn, salt },
    salt: `${salt}clue.`,
  };
};
