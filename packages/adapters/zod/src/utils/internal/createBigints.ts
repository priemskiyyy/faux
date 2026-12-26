import type { Bound } from "src/types/internal/Bound";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { createNumber } from "src/utils/internal/createNumber";

const HUGE = 999_999_999n;
/** How many a rule is asked about, out of each range. */
const TRIES = 100;
const RANGES = [100, 1000, 100_000, 999_999_999];

const toCommonStep = (one: bigint, other: bigint) => {
  let [large, small] = [one, other];

  while (small !== 0n) {
    [large, small] = [small, large % small];
  }

  return (one * other) / large;
};

const listBigints = (bounds: Bound[]) =>
  bounds.flatMap(({ value, isIncluded }) => {
    if (typeof value === "bigint") {
      return [{ value, isIncluded }];
    }

    return [];
  });

/** As with numbers, but one after the other, so that each is another one. */
export const createBigints = (
  { lows, highs, steps }: Limits,
  fits: (value: bigint) => boolean,
): Candidates => {
  const step = steps
    .filter((one) => typeof one === "bigint")
    .reduce(toCommonStep, 1n);

  const low = listBigints(lows)
    .map(({ value, isIncluded }) => {
      if (isIncluded) {
        return value;
      }

      return value + 1n;
    })
    .reduce<bigint | null>((most, one) => {
      if (most === null || one > most) {
        return one;
      }

      return most;
    }, null);

  const high = listBigints(highs)
    .map(({ value, isIncluded }) => {
      if (isIncluded) {
        return value;
      }

      return value - 1n;
    })
    .reduce<bigint | null>((least, one) => {
      if (least === null || one < least) {
        return one;
      }

      return least;
    }, null);

  const toStepAbove = (value: bigint) => {
    const rest = ((value % step) + step) % step;

    if (rest === 0n) {
      return value;
    }

    return value + step - rest;
  };

  const toStepBelow = (value: bigint) =>
    value - (((value % step) + step) % step);

  const last = high === null ? null : toStepBelow(high);

  const findFirst = () => {
    if (low !== null) {
      return toStepAbove(low);
    }

    if (last !== null && last < 0n) {
      return last - 100n * step;
    }

    return 0n;
  };

  const first = findFirst();
  const count = last === null ? null : (last - first) / step + 1n;

  const listGuesses = function* (seed: string) {
    const number = createNumber(seed);
    const all = Number(count ?? HUGE) - 1;

    for (const range of RANGES) {
      for (let turn = 0; turn < TRIES; turn += 1) {
        yield first + step * BigInt(number(0, Math.min(range, all)));
      }
    }

    for (let at = 0; at <= Math.min(TRIES, all); at += 1) {
      yield first + step * BigInt(at);
    }

    if (low !== null) {
      return;
    }

    for (const range of RANGES) {
      for (let turn = 0; turn < TRIES; turn += 1) {
        yield step * -BigInt(number(1, range));
      }
    }
  };

  return {
    readable: ({ index }) => {
      const turn = BigInt(index);

      return [
        turn,
        first + step * (count === null || count < 1n ? turn : turn % count),
      ];
    },
    smallest: () => [first],
    largest: () => [last ?? toStepBelow(first + HUGE)],
    make: (seed) => {
      if (count !== null && count < 1n) {
        return undefined;
      }

      for (const one of listGuesses(seed)) {
        if (fits(one)) {
          return one;
        }
      }

      return undefined;
    },
  };
};
