const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** How far away, the most likely one first. The others are for those that have to be a multiple of something, or are close to an end. */
const STEPS = [1, 2, 5, 10, 100, 0.1, 0.01];
const TIMES = [HOUR, DAY, MINUTE, 30 * DAY, 365 * DAY];
const CLOCK = [60, 1, 30];

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MOMENT = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}[\d:.]*)(Z|[+-]\d{2}:?\d{2})?$/;
const TIME = /^(\d{2}):(\d{2})(.*)$/;
const LAST_MINUTE = 24 * 60 - 1;

const toTwo = (number: number) => `${number}`.padStart(2, "0");

const moveTime = (value: string, by: number) => {
  const [, hours = "", minutes = "", rest = ""] = TIME.exec(value) ?? [];
  const moved = parseInt(hours, 10) * 60 + parseInt(minutes, 10) + by;

  if (moved < 0 || moved > LAST_MINUTE) {
    return [];
  }

  return [`${toTwo(Math.floor(moved / 60))}:${toTwo(moved % 60)}${rest}`];
};

const moveText = (value: string, side: number) => {
  if (TIME.test(value)) {
    return CLOCK.map((step) => moveTime(value, side * step));
  }

  const isDate = DATE.test(value);
  const [, moment = "", zone] = MOMENT.exec(value) ?? [];

  // Without a zone it would be a time of this machine, and another one on the next.
  const time = Date.parse(isDate ? value : `${moment}${zone ?? "Z"}`);

  if (Number.isNaN(time)) {
    return [];
  }

  return TIMES.map((step) => {
    const text = new Date(time + side * step).toISOString();

    if (isDate) {
      return [text.slice(0, 10)];
    }

    const alike = text.slice(0, -1).slice(0, moment.length);

    // Written like the one that was said, or else in one of the other ways.
    return [
      zone === undefined ? alike : `${alike}Z`,
      text,
      `${text.slice(0, 19)}Z`,
      text.slice(0, 19),
      text.slice(0, 16),
    ];
  });
};

/** What comes right after a value, or right before it with -1, for a rule such as "it starts before it ends". A list for each distance, with the ways to write that one. */
export const listNeighbors = (value: unknown, side: 1 | -1): unknown[][] => {
  if (typeof value === "number") {
    return STEPS.map((step) => [value + side * step]);
  }

  if (typeof value === "bigint") {
    return [1n, 10n, 100n].map((step) => [value + BigInt(side) * step]);
  }

  if (value instanceof Date) {
    return TIMES.map((step) => [new Date(value.getTime() + side * step)]);
  }

  if (typeof value === "string") {
    return moveText(value, side);
  }

  return [];
};
