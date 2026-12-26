import type { Task } from "src/types/internal/Task";

/** The tries that count for how much there is of something. Not for a tree inside of a tree, where it would be more of more. */
export const getGrowth = ({ loops, turn, rule }: Task) => {
  if (loops > rule.loops) {
    return { turn: 0, step: 0 };
  }

  return { turn, step: rule.turn };
};
