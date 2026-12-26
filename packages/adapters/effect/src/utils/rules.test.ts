import { Faux } from "@priemskiyyy/faux";
import { DateTime, Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const { Date: Day, Int, String: Text } = Schema;

const list = (it: Schema.Top, count: number) => {
  const Row = Schema.Struct({ id: Text, it });
  const { make } = new Faux({ read: effect(), from: { Row } }).scene();

  return make.many(Row, count).map((row) => row.it);
};

const isLater = Schema.makeFilter<Date>((value) => value > new Date());

const isMonday = Schema.makeFilter<Date>((value) => value.getUTCDay() === 1);

const isLaterMoment = Schema.makeFilter<DateTime.Utc>(
  (value) => value.epochMilliseconds > Date.now(),
);

describe("a date that nobody wonders about", () => {
  const cases = {
    "in the future": Day.check(isLater),
    "a monday": Day.check(isMonday),
    "a moment in the future": Schema.DateTimeUtc.check(isLaterMoment),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      const last = new Date().getUTCFullYear() + 5;
      const values = list(it, 20);

      for (const value of values) {
        const time = DateTime.isDateTime(value)
          ? value.epochMilliseconds
          : Number(value);

        expect(Schema.is(it)(value)).toBe(true);
        expect(new Date(time).getUTCFullYear()).toBeLessThanOrEqual(last);
      }

      expect(new Set(values.map(String)).size).toBeGreaterThan(1);
    });
  }
});

test("a number starts at zero, however far down it may go", () => {
  for (const value of list(Int.check(Schema.isInt32()), 20)) {
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(100);
  }
});
