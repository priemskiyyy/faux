import { Faux } from "@priemskiyyy/faux";
import { Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const { Number: Num, String: Text } = Schema;

const list = (name: string, it: Schema.Top, count = 3) => {
  const Row = Schema.Struct({ id: Text, [name]: it });
  const { make } = new Faux({ read: effect(), from: { Row } }).scene();

  return make
    .many(Row, count)
    .map((row) => Object.entries(row).find(([one]) => one === name)?.[1]);
};

const matching = (...patterns: RegExp[]) =>
  patterns.reduce<Schema.Codec<string>>(
    (schema, pattern) => schema.check(Schema.isPattern(pattern)),
    Text,
  );

describe("a pattern that Effect alone cannot write", () => {
  const cases = {
    "a color in any case": matching(/^#[0-9a-f]{6}$/i),
    "a number that does not start with a zero": matching(/^(?!0)\d{5}$/),
    "a line": matching(/^[a-z]{3}-\d$/m),
    "the end of a word": matching(/^[a-z]{4}\b[-x]\d$/),
    "a password": matching(/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#)(]).{8,}$/),
    "a set with a bracket": matching(/^(?![(\])])[(\])a]{2}$/),
    "several patterns": matching(/[A-Z]/, /[a-z]/, /\d/, /^\S{8,12}$/),
    "the end of an address": matching(/^\S[^\s@]*@\S+$/, /@acme\.com$/),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      expect(list("it", it, 20).every(Schema.is(it))).toBe(true);
    });
  }
});

test(
  "ten thousand ids with a pattern do not take forever",
  { timeout: 10_000 },
  () => {
    const hex = (count: number) => `[0-9a-f]{${count}}`;

    const Row = Schema.Struct({
      id: matching(
        new RegExp(
          `^usr_${hex(8)}-${hex(4)}-7${hex(3)}-[89ab]${hex(3)}-${hex(12)}$`,
        ),
      ),
    });

    const { make } = new Faux({ read: effect(), from: { Row } }).scene();
    const ids = make.many(Row, 10_000).map(({ id }) => id);

    expect(new Set(ids).size).toBe(10_000);
  },
);

test("a start, an end and something between them", () => {
  const Both = Text.check(
    Schema.isStartingWith("a"),
    Schema.isIncluding("--"),
    Schema.isEndingWith("z"),
  );

  expect(list("it", Both)).toEqual(["a--1z", "a--2z", "a--3z"]);
});

describe("a short text still says which one it is", () => {
  test("a slug", () => {
    const Slug = matching(/^[a-z0-9-]+$/).check(
      Schema.isMinLength(3),
      Schema.isMaxLength(50),
    );

    expect(list("slug", Slug)).toEqual(["slug-1", "slug-2", "slug-3"]);
  });

  test("one between three and five", () => {
    const Name = Text.check(Schema.isBetweenLength(3, 5));

    expect(list("username", Name)).toEqual(["user1", "user2", "user3"]);
  });
});

test("a uuid says whose it is", () => {
  const Key = Text.check(Schema.isUUID());
  const Visit = Schema.Struct({ id: Key, patientId: Key });
  const Doctor = Schema.Struct({ id: Key });
  const Trace = Schema.Struct({ id: Text.check(Schema.isUUID(7)) });

  const { make } = new Faux({
    read: effect(),
    from: { Visit, Doctor, Trace },
  }).scene();

  const visit = make(Visit);
  const all = [visit.id, visit.patientId, make(Doctor).id, make(Trace).id];

  expect(new Set(all.map((id) => id.slice(0, 8))).size).toBe(all.length);

  for (const id of all) {
    expect(id).toMatch(/^[0-9a-f]{8}-0000-[47]000-8000-000000000001$/);
  }
});

describe("a number in steps", () => {
  const inSteps = (step: number, minimum: number, maximum: number) =>
    Num.check(
      Schema.isMultipleOf(step),
      Schema.isBetween({ minimum, maximum }),
    );

  const cases = {
    "of five hundred": inSteps(500, 1, 9999),
    "of an hour": inSteps(3600, 1, 86_400),
    "of a part of one": inSteps(0.05, 0.1, 0.35),
    "of two at once": inSteps(4, 1, 100).check(Schema.isMultipleOf(6)),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      const values = list("it", it, 20);

      expect(values.every(Schema.is(it))).toBe(true);
      expect(new Set(values).size).toBeGreaterThan(1);
    });
  }

  test("and not always none", () => {
    const Thousands = Schema.Int.check(Schema.isMultipleOf(1000));

    expect(new Set(list("it", Thousands, 20)).size).toBeGreaterThan(1);
  });
});
