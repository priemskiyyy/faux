import { BigDecimal, DateTime, Duration } from "effect";

const LONG = [
  Duration.hours(1),
  Duration.days(1),
  Duration.minutes(1),
  Duration.days(30),
  Duration.days(365),
];

const NUMBERS = [1n, 10n, 100n].map((one) => BigDecimal.fromBigInt(one));

/** What comes right after a value that only Effect can count up, or right before it with -1. */
export const listAround = (value: unknown, side: 1 | -1): unknown[] => {
  if (DateTime.isDateTime(value)) {
    return LONG.map((long) =>
      DateTime.addDuration(value, Duration.times(long, side)),
    );
  }

  if (Duration.isDuration(value)) {
    return LONG.map((long) => Duration.sum(value, Duration.times(long, side)));
  }

  if (BigDecimal.isBigDecimal(value)) {
    const by = BigDecimal.fromBigInt(BigInt(side));

    return NUMBERS.map((one) =>
      BigDecimal.sum(value, BigDecimal.multiply(one, by)),
    );
  }

  return [];
};
