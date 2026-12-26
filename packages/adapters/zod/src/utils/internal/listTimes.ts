import { START } from "src/utils/internal/START";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const YEAR = 365 * DAY;
/** Values out of this many years still look like the ones around them. */
const NEAR = 2 * YEAR;
/** One day of the month is among so many. */
const TRIES = 200;
const YEARS = 100;

type Range = {
  number: (from: number, to: number) => number;
  /** Both can be without an end. */
  low: number;
  high: number;
};

const findStart = (low: number, high: number) => {
  if (START >= low && START <= high) {
    return START;
  }

  if (Number.isFinite(low)) {
    return low;
  }

  return high - NEAR;
};

/** Moments for a rule that nobody can look into, the ones that people expect first: a day of these two years, each midnight, any minute, and then the years before and after. */
export const listTimes = function* ({ number, low, high }: Range) {
  const start = findStart(low, high);
  const length = Math.min(high - start, NEAR);
  const days = Math.floor(length / DAY);
  const minutes = Math.floor(length / MINUTE);

  for (let turn = 0; turn < TRIES; turn += 1) {
    yield start + number(0, days) * DAY;
  }

  const midnight = Math.ceil(start / DAY) + number(0, days);

  for (let day = 0; day <= days; day += 1) {
    yield (midnight + day) * DAY;
    yield (midnight - day) * DAY;
  }

  for (let turn = 0; turn < TRIES; turn += 1) {
    yield start + number(0, minutes) * MINUTE;
  }

  for (let year = 1; year <= YEARS; year += 1) {
    yield start + year * YEAR + number(0, 364) * DAY;
    yield start - year * YEAR - number(0, 364) * DAY;
  }
};
