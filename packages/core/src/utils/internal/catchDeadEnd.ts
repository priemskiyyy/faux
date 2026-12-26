import { DeadEnd } from "src/utils/internal/DeadEnd";

export const catchDeadEnd = <Value>(run: () => Value) => {
  try {
    return run();
  } catch (error) {
    if (error instanceof DeadEnd) {
      return error;
    }

    throw error;
  }
};
