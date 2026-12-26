import type { Task } from "src/types/internal/Task";

/** A usual try. The first one is as it was asked for, and each of the others gives something else. */
export const toNextTry = (task: Task, turn: number): Task => {
  const { salt, loops } = task;

  if (turn === 0) {
    return task;
  }

  return {
    ...task,
    clues: [],
    turn: task.turn + turn,
    rule: { loops, turn, salt },
    salt: `${salt}${turn}.`,
  };
};
