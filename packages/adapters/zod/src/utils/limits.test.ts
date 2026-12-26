import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const toLength = (text: string) => text.length;

const limits: Record<string, [it: z.ZodType, least: unknown, most: unknown]> = {
  "a number": [z.number(), 0, 999_999_999],
  "a number from here to there": [z.number().min(2.5).max(7.5), 2.5, 7.5],
  "a number that is more and less": [z.int().gt(2).lt(8), 3, 7],
  "a part of one": [z.number().gt(0).lt(1), 0.5, 0.5],
  "a number below zero": [z.number().lt(-5), -106, -6],
  "a number up to one below zero": [z.number().max(-5), -105, -5],
  "several limits": [z.number().min(-40).min(5).max(90).max(7), 5, 7],
  "several open limits": [z.int().gt(1).min(1).lt(9).max(9), 2, 8],
  steps: [z.int().multipleOf(5).min(1).max(23), 5, 20],
  "steps that end on a limit": [z.int().multipleOf(5).gt(5).lt(20), 10, 15],
  "steps without a limit": [z.int().multipleOf(7), 0, 999_999_994],
  "steps below zero": [z.int().multipleOf(5).max(-3), -505, -5],
  "small steps": [z.number().multipleOf(0.01).min(0.5).max(1.5), 0.5, 1.5],
  "small steps that end on a limit": [
    z.number().multipleOf(0.05).min(0.1).max(0.35),
    0.1,
    0.35,
  ],
  "an int32": [z.int32(), -2_147_483_648, 2_147_483_647],
  "an uint32": [z.uint32(), 0, 4_294_967_295],
  "a bigint": [z.bigint(), 0n, 999_999_999n],
  "a bigint from here to there": [z.bigint().min(3n).max(9n), 3n, 9n],
  "a bigint that is more and less": [z.bigint().gt(3n).lt(9n), 4n, 8n],
  "a bigint below zero": [z.bigint().max(-3n), -103n, -3n],
  "a bigint in steps": [z.bigint().multipleOf(7n).min(1n).max(20n), 7n, 14n],
  "a bigint in steps, at its limits": [
    z.bigint().multipleOf(7n).min(7n).max(21n),
    7n,
    21n,
  ],
  "a bigint in steps, below zero": [
    z.bigint().multipleOf(7n).min(-20n).max(-1n),
    -14n,
    -7n,
  ],
  "a bigint in steps, without an end": [
    z.bigint().multipleOf(7n),
    0n,
    999_999_994n,
  ],
  "several limits of a bigint": [
    z.bigint().min(1n).min(5n).min(2n).max(9n).max(7n).max(8n),
    5n,
    7n,
  ],
  "an int64": [
    z.int64(),
    -9_223_372_036_854_775_808n,
    9_223_372_036_854_775_807n,
  ],
  "an uint64": [z.uint64(), 0n, 18_446_744_073_709_551_615n],
  "a date": [
    z.date().min(day("2030-01-01")).max(day("2030-02-01")),
    day("2030-01-01"),
    day("2030-02-01"),
  ],
  "a boolean": [z.boolean(), false, true],
  "a text": [z.string().max(3), "", "Don"],
  "a text of a length": [z.string().min(2).max(5), "aa", "Donau"],
  "a text that is there": [
    z.string().min(1).max(35),
    "a",
    "Donaudampfschifffahrtsgesellschaftx",
  ],
  "a list": [z.array(z.boolean()).min(1).max(3), [false], [true, true, true]],
  "a tuple": [
    z.tuple([z.boolean(), z.boolean().optional()]),
    [false],
    [true, true],
  ],
  "an enum": [z.enum(["A"]), "A", "A"],
  "one that says whether it worked": [z.success(z.string()), true, true],
  "a number as a text": [z.string().min(2).max(5).transform(toLength), 2, 5],
  "a text behind another": [z.string().max(4).pipe(z.string()), "", "Dona"],
};

const createRow = (it: z.ZodType) => z.object({ id: z.string(), it });

describe("the smallest and the largest that there can be", () => {
  for (const [name, [it, least, most]] of Object.entries(limits)) {
    test(name, () => {
      const Row = createRow(it);
      const { make } = new Faux({ read: zod(), from: { Row } }).scene();

      expect(make.smallest(Row).it).toEqual(least);
      expect(make.largest(Row).it).toEqual(most);
    });
  }

  test("a text without an end is long, and one with a far end, too", () => {
    const Row = z.object({
      id: z.string(),
      one: z.string(),
      far: z.string().max(200_000),
    });

    const { make } = new Faux({ read: zod(), from: { Row } }).scene();
    const { one, far } = make.largest(Row);

    expect([one.length, far.length]).toEqual([300, 100_000]);
  });
});
