import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const isWhole = (value: number) => Number.isInteger(value);
const toYear = (value: string | Date) => new Date(value).getUTCFullYear();

/** Later than now, whenever this runs. */
const isLater = (value: string | Date) => new Date(value) > new Date();

/** Rules that hold for a part of all values, so that one try is not enough. */
const rules = {
  "an even number": z
    .int()
    .min(10)
    .max(99)
    .refine((value) => value % 2 === 0),
  "one of a hundred": z.int().refine((value) => value % 100 === 37),
  "a large number": z.int().refine((value) => value > 5000),
  "a part of one": z.number().refine((value) => !isWhole(value)),
  "a part of one, between two": z
    .number()
    .min(0)
    .max(1)
    .refine((value) => value > 0.8 && value < 0.9),
  "a large part of one": z
    .number()
    .gt(0)
    .lt(1)
    .refine((value) => value > 0.8),
  "a number below zero": z.number().refine((value) => value < 0),
  "a bigint below zero": z.bigint().refine((value) => value < 0n),
  "an even bigint": z.bigint().refine((value) => value % 2n === 0n),
  "a large bigint": z.bigint().refine((value) => value > 5000n),
  "a day in the future": z.date().refine(isLater),
  "a day in the past": z.date().refine((value) => toYear(value) < 1990),
  "a monday": z.date().refine((value) => value.getUTCDay() === 1),
  "a midnight": z.date().refine((value) => value.getTime() % 86_400_000 === 0),
  "an evening": z.date().refine((value) => value.getUTCHours() > 20),
  "a monday of a month": z
    .date()
    .min(new Date("2031-03-01T00:00:00Z"))
    .max(new Date("2031-04-01T00:00:00Z"))
    .refine((value) => value.getUTCDay() === 1),
  "what will be a date": z.coerce.date().refine(isLater),
  "a moment in the future": z.iso.datetime().refine(isLater),
  "a written day in the future": z.iso.date().refine(isLater),
};

const list = (it: z.ZodType, count: number) => {
  const Row = z.object({ id: z.string(), it });
  const { make } = new Faux({ read: zod(), from: { Row } }).scene();

  return make.many(Row, count).map((row) => row.it);
};

describe("a rule that not every value passes", () => {
  for (const [name, it] of Object.entries(rules)) {
    test(name, () => {
      const values = list(it, 40);

      expect(values.every((value) => it.safeParse(value).success)).toBe(true);
      expect(new Set(values.map(String)).size).toBeGreaterThan(1);
    });
  }
});

describe("a date that nobody wonders about", () => {
  for (const name of [
    "a day in the future",
    "a moment in the future",
    "a written day in the future",
  ] satisfies (keyof typeof rules)[]) {
    test(name, () => {
      const last = new Date().getUTCFullYear() + 5;

      for (const value of list(rules[name], 20)) {
        expect(toYear(String(value))).toBeLessThanOrEqual(last);
      }
    });
  }

  test("a moment without a part of a second", () => {
    const [moment] = list(z.iso.datetime({ precision: 0 }), 1);

    expect(moment).toBe("2026-01-02T09:00:00Z");
  });
});

test("a number starts at zero, however far down it may go", () => {
  for (const value of list(z.int32(), 20)) {
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(100);
  }
});

test("two steps are one that is a step of both", () => {
  const { make } = new Faux({ read: zod() }).scene();

  expect(make.smallest(z.int().multipleOf(4).multipleOf(6).min(1))).toBe(12);

  expect(make.smallest(z.bigint().multipleOf(4n).multipleOf(6n).min(1n))).toBe(
    12n,
  );
});

test("a number with sixteen digits keeps all of them", () => {
  const Safe = z.int().min(Number.MAX_SAFE_INTEGER - 5);
  const { make } = new Faux({ read: zod() }).scene();

  expect(make.smallest(Safe)).toBe(Number.MAX_SAFE_INTEGER - 5);
  expect(make.largest(Safe)).toBe(Number.MAX_SAFE_INTEGER);
  expect(Safe.safeParse(make(Safe)).success).toBe(true);
});
