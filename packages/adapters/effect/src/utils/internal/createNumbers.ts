import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { toCommonStep } from "src/utils/internal/toCommonStep";

/** How far apart the numbers of a field without limits are. */
const RANGE = 100;
const HUGE = 999_999_999;

const toNumber = (value: Limits["low"]) => {
  if (typeof value === "number") {
    return value;
  }

  return null;
};

/** Without the last digits, which are wrong for a step such as 0.01. */
const round = (value: number) => {
  if (Number.isInteger(value)) {
    return value;
  }

  return Number.parseFloat(value.toPrecision(15));
};

/** Numbers between the limits, in steps of one or of what the schema says. Where none of them fits, the middle does. */
export const createNumbers = (limits: Limits): Candidates => {
  const { isAbove, isBelow } = limits;

  const [step = 1] = limits.steps.reduce<number[]>(
    (all, one) => [toCommonStep(all[0] ?? one, one)],
    [],
  );

  const [low, high] = [toNumber(limits.low), toNumber(limits.high)];

  const findLast = () => {
    if (high === null) {
      return null;
    }

    const last = Math.floor(round(high / step)) * step;

    if (isBelow && last === high) {
      return last - step;
    }

    return last;
  };

  const last = findLast();

  const findFirst = () => {
    if (low === null) {
      if (last !== null && last < 0) {
        return last - RANGE * step;
      }

      return 0;
    }

    const first = Math.ceil(round(low / step)) * step;

    if (isAbove && first === low) {
      return first + step;
    }

    return first;
  };

  const first = findFirst();
  const middle = ((low ?? 0) + (high ?? 0)) / 2;
  const all = Math.round(((last ?? Infinity) - first) / step);

  /** Zero is where people look first, unless there are only a few and all of them are of use. */
  const findNear = () => {
    const zero = Math.round(-first / step);

    if (all > RANGE && zero > 0 && zero <= all) {
      return zero;
    }

    return 0;
  };

  const near = findNear();
  const count = Math.min(RANGE, all - near);

  /** A rule of the user is only known to its check, so the next ones are asked, too. */
  const listFrom = (start: number, by: number) =>
    Array.from({ length: RANGE }, (_, at) => round(start + at * by));

  return {
    readable: ({ number }) => {
      if (count < 0) {
        return [middle];
      }

      const start = first + (near + number(0, count)) * step;

      return [...listFrom(start, step), ...listFrom(start, -step), middle];
    },
    smallest: () => [low ?? first, ...listFrom(first, step), middle],
    largest: () => {
      const end = last ?? Math.floor(HUGE / step) * step;

      return [high ?? end, ...listFrom(end, -step), middle];
    },
  };
};
