import type { ValueShape } from "src/types/internal/ValueShape";
import type { Tools } from "src/types/Tools";
import { isWrittenAlike } from "src/utils/internal/isWrittenAlike";
import { listSteps } from "src/utils/internal/listSteps";
import { rotate } from "src/utils/internal/rotate";

/** Every so many tries, one of them goes above what somebody said, and another one below it. */
const ROUND = 8;

const SIDES = new Map<number, 1 | -1>([
  [1, 1],
  [3, -1],
]);

type Options = {
  shape: ValueShape;
  /** What somebody said, of the fields next to it first. */
  near: unknown[];
  turn: number;
  number: Tools["number"];
};

/** What a rule over several fields may want here, because of what somebody said next to it: the same, or what comes before or after it. Nobody knows which one of them the rule is about, so they take turns. */
export const listNear = ({ shape, near, turn, number }: Options): unknown[] => {
  if (near.length === 0) {
    return [];
  }

  const isRight = (one: unknown) => one !== undefined && shape.fits(one);
  // A plain text has nothing that comes after it.
  const isPlainText = shape.type === "string" && shape.format === null;

  if (isWrittenAlike(shape, turn)) {
    const round = Math.floor(turn / (isPlainText ? 2 : 4)) - 1;

    return rotate(near.filter(isRight), round);
  }

  const side = SIDES.get(turn % ROUND);

  if (isPlainText || side === undefined) {
    return [];
  }

  const round = Math.floor(turn / ROUND);

  const each = near.flatMap((one) => {
    const steps = listSteps(shape, one, side);

    if (steps.length === 0) {
      return [];
    }

    return [steps];
  });

  return rotate(each, round).flatMap((steps) =>
    // Two fields that both come before it are not the same distance away every time.
    rotate(steps, round === 0 ? 0 : number(0, steps.length - 1)),
  );
};
