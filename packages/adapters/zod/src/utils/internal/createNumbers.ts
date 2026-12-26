import type { Bound } from "src/types/internal/Bound";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import type { NumberOf } from "src/types/internal/NumberOf";
import { createNumber } from "src/utils/internal/createNumber";
import { toCommonStep } from "src/utils/internal/toCommonStep";

/** How far apart the numbers of a field without limits are. */
const RANGE = 100;
const HUGE = 999_999_999;
/** How many a rule is asked about, out of each range. */
const TRIES = 100;
const RANGES = [RANGE, RANGE * 10, RANGE * 1000, Infinity];
/** The numbers between two whole ones, and between two limits that are next to each other. */
const PARTS = 1000;

const toNumber = (value: Bound["value"]) => {
  if (value instanceof Date) {
    return value.getTime();
  }

  return Number.parseFloat(`${value}`);
};

/** Without the last digits, which are wrong for a step such as 0.01. */
const round = (value: number) => {
  if (Number.isInteger(value)) {
    return value;
  }

  return Number.parseFloat(value.toPrecision(15));
};

const findLowest = (highs: Bound[]) => {
  if (highs.length === 0) {
    return null;
  }

  return Math.min(...highs.map(({ value }) => toNumber(value)));
};

const findHighest = (lows: Bound[]) => {
  if (lows.length === 0) {
    return null;
  }

  return Math.max(...lows.map(({ value }) => toNumber(value)));
};

const isExcluded = (bounds: Bound[], value: number) =>
  bounds.some((bound) => !bound.isIncluded && toNumber(bound.value) === value);

export const createNumbers = (
  { lows, highs, steps }: Limits,
  fits: (value: number) => boolean,
): Candidates => {
  const [step = 1] = steps
    .map(toNumber)
    .reduce<number[]>((all, one) => [toCommonStep(all[0] ?? one, one)], []);

  const low = findHighest(lows);
  const high = findLowest(highs);

  const findLast = () => {
    if (high === null) {
      return null;
    }

    const last = Math.floor(round(high / step)) * step;

    if (isExcluded(highs, last)) {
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

    if (isExcluded(lows, first)) {
      return first + step;
    }

    return first;
  };

  const first = findFirst();
  const middle = ((low ?? 0) + (high ?? 0)) / 2;

  const all =
    last === null
      ? Math.max(RANGE, Math.floor((HUGE - first) / step))
      : Math.floor((last - first) / step);

  /** Zero is where people look first, unless there are only a few and all of them are of use. */
  const findStart = () => {
    const zero = Math.round(-first / step);

    if (all > RANGE && zero > 0 && zero <= all) {
      return zero;
    }

    return 0;
  };

  const start = findStart();
  const near = Math.min(RANGE, all - start);

  const getAt = (at: number) => round(first + at * step);

  const listSteps = function* (number: NumberOf) {
    for (const range of RANGES) {
      for (let turn = 0; turn < TRIES; turn += 1) {
        yield start + number(0, Math.min(range, all - start));
      }
    }

    for (let at = 0; at <= Math.min(RANGE, all); at += 1) {
      yield at;
      yield start + at;
      yield all - at;
    }

    if (low !== null) {
      return;
    }

    for (const range of RANGES) {
      for (let turn = 0; turn < TRIES; turn += 1) {
        yield -number(1, Math.min(range, HUGE));
      }
    }
  };

  const listGuesses = function* (seed: string) {
    const number = createNumber(seed);

    if (all >= 0) {
      for (const at of listSteps(number)) {
        yield getAt(at);
      }
    }

    const from = low ?? first;
    const length = Math.min((high ?? Infinity) - from, RANGE);

    for (let turn = 0; turn < TRIES * 5; turn += 1) {
      yield round(from + (length * number(1, PARTS)) / PARTS);
    }
  };

  return {
    readable: ({ number }) => [
      ...(near < 0 ? [] : [getAt(start + number(0, near))]),
      middle,
      1,
      0,
    ],
    smallest: () => [low ?? getAt(0), getAt(0), middle],
    largest: () => [
      high ?? Math.floor(HUGE / step) * step,
      ...(last === null
        ? [Math.floor(Number.MAX_SAFE_INTEGER / step) * step]
        : [round(last)]),
      middle,
    ],
    make: (seed) => {
      for (const one of listGuesses(seed)) {
        if (fits(one)) {
          return one;
        }
      }

      return undefined;
    },
  };
};
