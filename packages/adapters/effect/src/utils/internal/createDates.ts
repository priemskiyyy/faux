import { DateTime } from "effect";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { createNumber } from "src/utils/internal/createNumber";
import { listTimes } from "src/utils/internal/listTimes";
import { START } from "src/utils/internal/START";
import { toDay } from "src/utils/internal/toDay";

const DAY = 86_400_000;

const toTime = (value: Limits["low"], more: number) => {
  if (value instanceof Date) {
    return value.getTime() + more;
  }

  return null;
};

export const createDates = (
  limits: Limits,
  fits: (value: unknown) => boolean,
): Candidates => {
  const low = toTime(limits.low, limits.isAbove ? 1 : 0);
  const high = toTime(limits.high, limits.isBelow ? -1 : 0);

  const days = Math.max(
    1,
    Math.floor(((high ?? Infinity) - (low ?? -Infinity)) / DAY),
  );

  const toMoments = (times: (number | null)[]) =>
    times.flatMap((time) => {
      if (time === null) {
        return [];
      }

      return [
        new Date(time),
        DateTime.makeUnsafe(time),
        DateTime.makeZonedUnsafe(time, { timeZone: "Europe/Berlin" }),
      ];
    });

  return {
    readable: ({ index }) =>
      toMoments([
        START + toDay(index),
        low === null ? null : low + toDay(index % days),
        high === null ? null : high - toDay(index),
        low,
        high,
      ]),
    smallest: () => toMoments([low]),
    largest: () => toMoments([high]),
    make: (seed) => {
      const range = { low: low ?? -Infinity, high: high ?? Infinity };

      for (const time of listTimes({ number: createNumber(seed), ...range })) {
        const moment = toMoments([time]).find(fits);

        if (moment !== undefined) {
          return moment;
        }
      }

      return undefined;
    },
  };
};
