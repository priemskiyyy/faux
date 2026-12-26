import type { ValueShape } from "src/types/internal/ValueShape";

/** The tries take turns: one where every field goes its own way, one where plain texts are alike, another one of the first kind, and one where all of them are alike. */
const ROUND = 4;
const TEXTS = 2;

/** Whether a field is written like the ones next to it in this try. A rule such as "the password again" asks for that, and one such as "from is before to" for the opposite. */
export const isWrittenAlike = (shape: ValueShape, turn: number) => {
  if (turn === 0) {
    return false;
  }

  if (turn % ROUND === TEXTS) {
    return shape.type === "string" && shape.format === null;
  }

  return turn % ROUND === 0;
};
