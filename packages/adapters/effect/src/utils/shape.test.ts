import { Faux } from "@priemskiyyy/faux";
import type { Shape } from "@priemskiyyy/faux";
import {
  BigDecimal,
  Chunk,
  Duration,
  HashMap,
  HashSet,
  Option,
  Redacted,
  Schema,
} from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const { shape } = effect();

const getFields = (one: Shape) => {
  if (one.is !== "object") {
    return [];
  }

  return one.fields.map(({ name, isOptional }) => [name, isOptional]);
};

const getMembers = (one: Shape) => {
  if (one.is !== "union") {
    return [];
  }

  return one.of.map((member) => {
    if (member.is === "literal") {
      return member.value;
    }

    return member.is;
  });
};

const getValue = (one: Shape) => {
  if (one.is !== "value") {
    return null;
  }

  return [one.type, one.format, one.brand];
};

const isShort = Schema.isMaxLength(9);

describe("the shape", () => {
  test("says which fields may be missing", () => {
    const One = Schema.Struct({
      there: Schema.String,
      key: Schema.optionalKey(Schema.String),
      optional: Schema.optional(Schema.String),
      undefined: Schema.UndefinedOr(Schema.String),
      null: Schema.NullOr(Schema.String),
    });

    expect(getFields(shape(One))).toEqual([
      ["there", false],
      ["key", true],
      ["optional", true],
      ["undefined", false],
      ["null", false],
    ]);
  });

  test("says how long a list is", () => {
    const text = Schema.String;

    const of = (schema: Schema.Top) => {
      const one = shape(schema);

      if (one.is !== "list") {
        return null;
      }

      return [one.least, one.most, one.each?.length ?? 0];
    };

    expect(of(Schema.Array(text))).toEqual([0, null, 0]);
    expect(of(Schema.NonEmptyArray(text))).toEqual([1, null, 1]);
    expect(of(Schema.Tuple([text, text]))).toEqual([2, 2, 2]);

    expect(of(Schema.Tuple([text, Schema.optionalKey(text)]))).toEqual([
      1, 2, 2,
    ]);

    expect(of(Schema.TupleWithRest(Schema.Tuple([text]), [text]))).toEqual([
      1,
      null,
      1,
    ]);

    expect(
      of(
        Schema.Array(text).check(Schema.isMinLength(2), Schema.isMaxLength(5)),
      ),
    ).toEqual([2, 5, 0]);
  });

  test("knows every value of an enum, and in its order", () => {
    const sign = Symbol("sign");

    expect(getMembers(shape(Schema.Literals(["B", "A"])))).toEqual(["B", "A"]);

    expect(getMembers(shape(Schema.Enum({ Low: 0, High: "high" })))).toEqual([
      0,
      "high",
    ]);

    expect(getMembers(shape(Schema.NullOr(Schema.String)))).toEqual([
      "value",
      null,
    ]);

    expect(getMembers(shape(Schema.Never))).toEqual([]);

    expect(shape(Schema.UniqueSymbol(sign))).toMatchObject({
      is: "literal",
      value: sign,
    });
  });

  test("says which kind of value it is, for whoever gives values", () => {
    const { String: Text } = Schema;

    expect(getValue(shape(Text))).toEqual(["string", null, null]);

    expect(getValue(shape(Text.check(Schema.isUUID())))).toEqual([
      "string",
      "uuid",
      null,
    ]);

    expect(getValue(shape(Text.check(Schema.isULID())))).toEqual([
      "string",
      "ulid",
      null,
    ]);

    expect(getValue(shape(Text.pipe(Schema.brand("City"))))).toEqual([
      "string",
      null,
      "City",
    ]);

    expect(getValue(shape(Schema.Int))).toEqual(["number", null, null]);
    expect(getValue(shape(Schema.BigInt))).toEqual(["bigint", null, null]);
    expect(getValue(shape(Schema.Boolean))).toEqual(["boolean", null, null]);
    expect(getValue(shape(Schema.Symbol))).toEqual(["symbol", null, null]);
    expect(getValue(shape(Schema.Date))).toEqual(["other", null, null]);
    expect(getValue(shape(Schema.Any))).toEqual(["unknown", null, null]);
  });
});

describe("the key of a schema", () => {
  const Slug = Schema.String.check(Schema.isPattern(/^[a-z]+$/));
  const City = Schema.String.pipe(Schema.brand("City"));
  const Place = Schema.Struct({ id: Schema.String, city: City });

  const same: Record<string, [Schema.Top, Schema.Top]> = {
    "the same one": [Slug, Slug],
    "with a description": [Slug, Slug.annotate({ description: "x" })],
    "one that may be missing": [Slug, Schema.optionalKey(Slug)],
    "a brand": [City, Schema.String.pipe(Schema.brand("City"))],
    "a brand with one more rule": [City, City.check(isShort)],
    "a row with a description": [Place, Place.annotate({ description: "x" })],
    "a row that may be missing": [Place, Schema.optionalKey(Place)],
    "a row that is written as a text": [Place, Schema.toType(Place)],
  };

  for (const [name, [one, other]] of Object.entries(same)) {
    test(`is the same: ${name}`, () => {
      const reader = effect();

      expect(reader.shape(other).key).toBe(reader.shape(one).key);
    });
  }

  const others: Record<string, [Schema.Top, Schema.Top]> = {
    "one more rule": [Slug, Slug.check(isShort)],
    "a plain text, which is nobody's": [
      Schema.String,
      Schema.String.annotate({}),
    ],
    "a text of Effect itself": [
      Schema.NonEmptyString,
      Schema.NonEmptyString.annotate({}),
    ],
    "two brands": [City, Schema.String.pipe(Schema.brand("Town"))],
    "a row with a rule": [Place, Place.check(Schema.makeFilter(() => true))],
    "two rows with the same fields": [
      Place,
      Schema.Struct({ id: Schema.String, city: City }),
    ],
  };

  for (const [name, [one, other]] of Object.entries(others)) {
    test(`is another one: ${name}`, () => {
      const reader = effect();

      expect(reader.shape(other).key).not.toBe(reader.shape(one).key);
    });
  }
});

describe("readable, also where something is made by a function", () => {
  const { String: Text, Number: Num } = Schema;

  const things: Record<string, [Schema.Top, unknown]> = {
    set: [
      Schema.ReadonlySet(Text).check(Schema.isMaxSize(1)),
      new Set(["it 1"]),
    ],
    chunk: [Schema.Chunk(Text), Chunk.of("it 1001")],
    "hash set": [Schema.HashSet(Text), HashSet.make("it 1001")],
    redacted: [Schema.Redacted(Text), Redacted.make("it 1")],
    duration: [Schema.Duration, Duration.minutes(1)],
    decimal: [Schema.BigDecimal, BigDecimal.fromBigInt(1n)],
    url: [Schema.URL, new URL("https://example.test/1")],
    bytes: [Schema.Uint8Array, Uint8Array.of(1)],
    date: [Schema.Date, new Date("2026-01-02T09:00:00.000Z")],
    symbol: [Schema.Symbol, Symbol.for("it 1")],
    unknown: [Schema.Unknown, "it 1"],
    object: [Schema.ObjectKeyword, {}],
    record: [Schema.Record(Text, Num).check(Schema.isMaxProperties(0)), {}],
  };

  for (const [name, [it, value]] of Object.entries(things)) {
    test(name, () => {
      const Row = Schema.Struct({ id: Text, it });
      const { make } = new Faux({ read: effect(), from: { Row } }).scene();

      expect(make(Row).it).toEqual(value);
    });
  }

  test("an option is there or not, and it is there in the largest", () => {
    const Row = Schema.Struct({ id: Text, it: Schema.Option(Text) });
    const { make } = new Faux({ read: effect(), from: { Row } }).scene();
    const some = make.many(Row, 20).map(({ it }) => it);

    expect(some).toContainEqual(Option.none());
    expect(some.some(Option.isSome)).toBe(true);
    expect(make.smallest(Row).it).toEqual(Option.none());
    expect(Option.isSome(make.largest(Row).it)).toBe(true);
  });

  test("a map has the key and the value", () => {
    const Row = Schema.Struct({
      id: Text,
      map: Schema.ReadonlyMap(Text, Schema.Literal("X")),
      hashMap: Schema.HashMap(Text, Schema.Literal("X")),
    });

    const { make } = new Faux({ read: effect(), from: { Row } }).scene();
    const { map, hashMap } = make(Row);

    expect([...map][0]).toEqual(["map 1001", "X"]);
    expect(HashMap.get(hashMap, "hashMap 1001")).toEqual(Option.some("X"));
  });

  test("a record that may not be empty has a name in it", () => {
    const Row = Schema.Struct({
      id: Text,
      prices: Schema.Record(Text, Schema.Literal(5)).check(
        Schema.isMinProperties(1),
      ),
    });

    const { make } = new Faux({ read: effect(), from: { Row } }).scene();

    expect(Object.entries(make(Row).prices)[0]).toEqual(["prices 1001", 5]);
  });
});

describe("what is wrong with a value", () => {
  const Row = Schema.Struct({ id: Schema.String, size: Schema.Int });

  test("nothing", () => {
    expect(effect().problem(Row, { id: "x", size: 1 })).toBeNull();
  });

  test("it names the field, and is short enough to read", () => {
    const many = "x".repeat(5000);
    const problem = effect().problem(Row, { id: "x", size: many });

    expect(problem).toContain("size");
    expect(problem?.length).toBeLessThanOrEqual(300);
  });

  test("a field that nobody knows is a mistake, too", () => {
    expect(effect().problem(Row, { id: "x", size: 1, more: 1 })).toContain(
      "more",
    );
  });

  test("the name is its identifier, or nothing", () => {
    expect(effect().name(Row)).toBeNull();
    expect(effect().name(Row.annotate({ identifier: "Row" }))).toBe("Row");
  });
});
