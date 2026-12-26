import type { ListShape } from "src/types/internal/ListShape";

/** What is in an option is as alone there as without it, and a key and its value belong together. So they are no places of their own. */
export const isOneThing = ({ wrap, most, each }: ListShape) => {
  if (wrap === undefined) {
    return false;
  }

  return most === 1 || each !== undefined;
};
