import { Faux } from "@priemskiyyy/faux";
import { Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const { BigInt: Big, Date: Day, Int, Number: Num, String: Text } = Schema;

const above = Schema.isGreaterThan;
const below = Schema.isLessThan;
const from = Schema.isGreaterThanOrEqualTo;
const upTo = Schema.isLessThanOrEqualTo;

const steps = Schema.isMultipleOf(5);

const limits: Record<string, [it: Schema.Top, least: unknown, most: unknown]> =
  {
    "a number": [Num, 0, 999_999_999],
    "a number from here to there": [Num.check(from(2.5), upTo(7.5)), 2.5, 7.5],
    "a number that is more and less": [Int.check(above(2), below(8)), 3, 7],
    "a part of one": [Num.check(above(0), below(1)), 0.5, 0.5],
    "a number below zero": [Int.check(below(-5)), -106, -6],
    "a number up to one below zero": [Int.check(upTo(-5)), -105, -5],
    "several limits": [Num.check(from(-40), from(5), upTo(90), upTo(7)), 5, 7],
    "limits between whole numbers": [Int.check(from(1.5), upTo(4.5)), 2, 4],
    steps: [Int.check(steps, from(1), upTo(23)), 5, 20],
    "a bigint": [Big, 0n, 999_999_999n],
    "a bigint from here to there": [
      Big.check(Schema.isBetweenBigInt({ minimum: 3n, maximum: 9n })),
      3n,
      9n,
    ],
    "a bigint that is more and less": [
      Big.check(Schema.isGreaterThanBigInt(3n), Schema.isLessThanBigInt(9n)),
      4n,
      8n,
    ],
    "a bigint below zero": [
      Big.check(Schema.isLessThanOrEqualToBigInt(-3n)),
      -103n,
      -3n,
    ],
    "a date": [
      Day.check(
        Schema.isBetweenDate({
          minimum: day("2030-01-01"),
          maximum: day("2030-02-01"),
        }),
      ),
      day("2030-01-01"),
      day("2030-02-01"),
    ],
    "a boolean": [Schema.Boolean, false, true],
    "a text": [Text.check(Schema.isMaxLength(3)), "", "Don"],
    "a text of a length": [
      Text.check(Schema.isBetweenLength(2, 5)),
      "aa",
      "Donau",
    ],
    "a list": [
      Schema.Array(Schema.Boolean).check(
        Schema.isMinLength(1),
        Schema.isMaxLength(3),
      ),
      [false],
      [true, true, true],
    ],
    "a tuple": [
      Schema.Tuple([Schema.Boolean, Schema.optionalKey(Schema.Boolean)]),
      [false],
      [true, true],
    ],
    "an enum": [Schema.Literals(["A"]), "A", "A"],
  };

describe("the smallest and the largest that there can be", () => {
  for (const [name, [it, least, most]] of Object.entries(limits)) {
    test(name, () => {
      const Row = Schema.Struct({ id: Schema.String, it });
      const { make } = new Faux({ read: effect(), from: { Row } }).scene();

      expect(make.smallest(Row).it).toEqual(least);
      expect(make.largest(Row).it).toEqual(most);
    });
  }

  test("a text without an end is long, and one with a far end, too", () => {
    const Row = Schema.Struct({
      id: Schema.String,
      one: Schema.String,
      far: Schema.String.check(Schema.isMaxLength(200_000)),
    });

    const { make } = new Faux({ read: effect(), from: { Row } }).scene();
    const { one, far } = make.largest(Row);

    expect([one.length, far.length]).toEqual([300, 100_000]);
  });
});
