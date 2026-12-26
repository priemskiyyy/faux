import type { Bound } from "src/types/internal/Bound";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { createNumber } from "src/utils/internal/createNumber";
import { listTimes } from "src/utils/internal/listTimes";
import { START } from "src/utils/internal/START";
import { toDay } from "src/utils/internal/toDay";

const DAY = 86_400_000;

const toTimes = (bounds: Bound[], after: number) =>
  bounds.flatMap(({ value, isIncluded }) => {
    if (value instanceof Date) {
      return [value.getTime() + (isIncluded ? 0 : after)];
    }

    return [];
  });

export const createDates = (
  { lows, highs }: Limits,
  fits: (value: Date) => boolean,
): Candidates => {
  const low = Math.max(...toTimes(lows, 1));
  const high = Math.min(...toTimes(highs, -1));
  const days = Math.max(1, Math.floor((high - low) / DAY));

  const toDates = (times: number[]) =>
    times.flatMap((time) => {
      if (Number.isFinite(time)) {
        return [new Date(time)];
      }

      return [];
    });

  return {
    readable: ({ index }) =>
      toDates([
        START + toDay(index),
        low + toDay(index % days),
        high - toDay(index),
        low,
        high,
      ]),
    smallest: () => toDates([low]),
    largest: () => toDates([high]),
    make: (seed) => {
      for (const time of listTimes({ number: createNumber(seed), low, high })) {
        const date = new Date(time);

        if (fits(date)) {
          return date;
        }
      }

      return undefined;
    },
  };
};
