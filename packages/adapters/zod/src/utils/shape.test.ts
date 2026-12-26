import type { Hint, Shape } from "@priemskiyyy/faux";
import { kinds } from "src/utils/kinds.fixture";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const hint: Hint = {
  name: "it",
  owner: "row",
  index: 1,
  number: (from) => from,
};

const getFields = (shape: Shape) => {
  if (shape.is !== "object") {
    return [];
  }

  return shape.fields.map(({ name, isOptional }) => [name, isOptional]);
};

const getMembers = (shape: Shape) => {
  if (shape.is !== "union") {
    return [];
  }

  return shape.of.map((one) => {
    if (one.is === "literal") {
      return one.value;
    }

    return one.is;
  });
};

describe("a wrong value is explained by Zod itself, also next to one that is changed", () => {
  for (const [name, it] of Object.entries(kinds)) {
    test(name, () => {
      const One = z.object({ id: z.string(), it });
      const problem = zod().problem(One, { id: 5, it: undefined });

      expect(problem?.split(";")[0]).toBe(
        "id: Invalid input: expected string, received number",
      );
    });
  }
});

describe("what Faux says of a wrong value, where Zod cannot be asked", () => {
  const Size = z.string().transform((text) => text.length);

  const One = z.object({
    size: Size,
    kind: z.enum(["A", "B"]),
    only: z.literal("X"),
    in: z.object({ size: Size }),
    pair: z.tuple([Size, z.string().optional()]),
    list: z.array(Size).min(1).max(2),
    none: z.never().optional(),
    note: z.string().optional(),
  });

  const right = {
    size: 1,
    kind: "A",
    only: "X",
    in: { size: 1 },
    pair: [1],
    list: [1],
  };

  const Longer = One.refine(({ size }) => size < 9);

  const cases: Record<string, [value: unknown, problem: string | null]> = {
    "all is right": [right, null],
    "an optional one is there": [{ ...right, note: "x", pair: [1, "x"] }, null],
    "a wrong one of several": [{ ...right, kind: "C" }, "kind: Not this value"],
    "not the only one": [{ ...right, only: "Y" }, "only: Not this value"],
    "no object": [{ ...right, in: 5 }, "in: Not an object"],
    "a list for an object": [{ ...right, in: [] }, "in: Not an object"],
    "null for an object": [{ ...right, in: null }, "in: Not an object"],
    "no list": [{ ...right, list: 5 }, "list: Not a list of the right length"],
    "a list that is too short": [
      { ...right, list: [] },
      "list: Not a list of the right length",
    ],
    "a list that is too long": [
      { ...right, list: [1, 2, 3] },
      "list: Not a list of the right length",
    ],
    "a tuple that is too long": [
      { ...right, pair: [1, "x", 1] },
      "pair: Not a list of the right length",
    ],
    "a wrong one in a tuple": [
      { ...right, pair: [1, 5] },
      "pair.1: Invalid input: expected string, received number",
    ],
    "something where nothing can be": [
      { ...right, none: 1 },
      "none: Nothing can be here",
    ],
    "a rule over the whole": [
      { ...right, size: 9 },
      "Breaks a rule of its own",
    ],
    "nothing at all": [undefined, "Not an object"],
  };

  for (const [name, [value, problem]] of Object.entries(cases)) {
    test(name, () => {
      expect(zod().problem(Longer, value)).toBe(problem);
    });
  }
});

describe("what Zod says", () => {
  test("names each field, up to three", () => {
    const One = z.object({ a: z.int(), b: z.int(), c: z.int(), d: z.int() });
    const problem = zod().problem(One, { a: "", b: { c: 1 }, c: "", d: "" });

    expect(problem?.split("; ").map((one) => one.split(":")[0])).toEqual([
      "a",
      "b",
      "c",
    ]);
  });

  test("is that nobody waits for a rule that is async", () => {
    const One = z.object({ a: z.string().refine(() => Promise.resolve(true)) });

    expect(zod().problem(One, { a: "x" })).toBe(
      "It has a rule or a transform that is async, and Faux does not wait for one",
    );
  });

  test("has no name in front where it is about the whole", () => {
    const Even = z.int().refine((value) => value % 2 === 0, "Not even");

    expect(zod().problem(Even, 3)).toBe("Not even");
    expect(zod().problem(z.object({ a: Even }), { a: 3 })).toBe("a: Not even");
  });

  test("is what a rule threw, too", () => {
    const Broken = z.string().refine(() => {
      throw new Error("a mistake in the rule");
    });

    const Odd = z.string().refine(() => {
      const thrown: unknown = "no error";

      throw thrown;
    });

    expect(zod().problem(Broken, "x")).toBe("a mistake in the rule");
    expect(zod().problem(Odd, "x")).toBe("string");
  });

  test("is an answer now. A rule that has to wait has none", () => {
    const Later = z.string().refine(() => Promise.resolve(true));

    expect(zod().problem(Later, "x")).toMatch(/async|Promise/i);
  });
});

describe("the shape", () => {
  const { shape } = zod();

  test("says which fields may be missing", () => {
    const One = z.object({
      there: z.string(),
      optional: z.string().optional(),
      nullable: z.string().optional().nullable(),
      nullish: z.string().nullish(),
      readonly: z.string().optional().readonly(),
      caught: z.string().optional().catch("x"),
      union: z.union([z.string(), z.number().optional()]),
      lazy: z.lazy(() => z.string().optional()),
      piped: z.string().optional().pipe(z.string().optional()),
      filled: z.string().optional().default("x"),
      prefilled: z.string().optional().prefault("x"),
      asked: z.string().optional().nonoptional(),
      piping: z.string().optional().pipe(z.any()),
      ruled: z
        .string()
        .optional()
        .refine((one) => one !== "x"),
      needed: z
        .string()
        .optional()
        .refine((one) => one !== undefined),
      undefined: z.undefined(),
    });

    expect(getFields(shape(One))).toEqual([
      ["there", false],
      ["optional", true],
      ["nullable", true],
      ["nullish", true],
      ["readonly", true],
      ["caught", true],
      ["union", true],
      ["lazy", true],
      ["piped", true],
      ["filled", false],
      ["prefilled", false],
      ["asked", false],
      ["piping", false],
      ["ruled", true],
      ["needed", false],
      ["undefined", false],
    ]);
  });

  test("says which keys of a record may be missing", () => {
    const Letter = z.enum(["A", "B"]);

    expect(getFields(shape(z.record(Letter, z.string())))).toEqual([
      ["A", false],
      ["B", false],
    ]);

    expect(getFields(shape(z.partialRecord(Letter, z.string())))).toEqual([
      ["A", true],
      ["B", true],
    ]);

    expect(getFields(shape(z.record(Letter, z.string().optional())))).toEqual([
      ["A", true],
      ["B", true],
    ]);

    expect(
      getFields(shape(z.record(z.union([Letter, z.literal("C")]), z.any()))),
    ).toEqual([
      ["A", false],
      ["B", false],
      ["C", false],
    ]);

    // A text next to the literals can be any key.
    expect(shape(z.record(z.union([Letter, z.string()]), z.string())).is).toBe(
      "list",
    );
  });

  test("says how long a list is", () => {
    const { array, boolean, string, tuple } = z;

    const of = (schema: z.ZodType) => {
      const one = shape(schema);

      if (one.is !== "list") {
        return null;
      }

      return [one.least, one.most, one.each?.length ?? 0];
    };

    expect(of(array(string()))).toEqual([0, null, 0]);
    expect(of(array(string()).min(1).min(2).max(9).max(5))).toEqual([2, 5, 0]);
    expect(of(array(string()).length(3))).toEqual([3, 3, 0]);
    expect(of(tuple([string(), boolean()]))).toEqual([2, 2, 2]);
    expect(of(tuple([string(), boolean().optional()]))).toEqual([1, 2, 2]);
    expect(of(tuple([string().optional(), boolean()]))).toEqual([2, 2, 2]);
    expect(of(tuple([string()], boolean()))).toEqual([1, null, 1]);
  });

  test("knows every value of an enum, and in its order", () => {
    expect(getMembers(shape(z.enum(["B", "A"])))).toEqual(["B", "A"]);
    expect(getMembers(shape(z.literal(["X", 5, null])))).toEqual([
      "X",
      5,
      null,
    ]);
    expect(getMembers(shape(z.enum({ Low: 0, High: 1 })))).toEqual([0, 1]);
    expect(getMembers(shape(z.enum(["A"]).nullable()))).toEqual([
      "union",
      null,
    ]);
    expect(getMembers(shape(z.success(z.string())))).toEqual([true, false]);
    expect(getMembers(shape(z.never()))).toEqual([]);
    expect(shape(z.nan())).toMatchObject({ is: "literal", value: Number.NaN });
    expect(shape(z.null())).toMatchObject({ is: "literal", value: null });
  });

  test("says which kind of value it is, for whoever gives values", () => {
    const of = (schema: z.ZodType) => {
      const one = shape(schema);

      if (one.is !== "value") {
        return null;
      }

      return [one.type, one.format];
    };

    expect(of(z.string())).toEqual(["string", null]);
    expect(of(z.email())).toEqual(["string", "email"]);
    expect(of(z.iso.date())).toEqual(["string", "date"]);
    expect(of(z.templateLiteral(["a", z.number()]))).toEqual(["string", null]);
    expect(of(z.int())).toEqual(["number", "safeint"]);
    expect(of(z.int64())).toEqual(["bigint", "int64"]);
    expect(of(z.date())).toEqual(["date", null]);
    expect(of(z.boolean())).toEqual(["boolean", null]);
    expect(of(z.instanceof(URL))).toEqual(["custom", null]);

    expect(
      of(
        z
          .string()
          .transform(() => 5)
          .pipe(z.int()),
      ),
    ).toEqual(["number", "safeint"]);

    expect(of(z.string().transform(() => 5))).toEqual(["other", null]);
  });

  test("is the same one for the same schema, also when it is described", () => {
    const reader = zod();
    const CustomerId = z.string();
    const id = reader.shape(CustomerId);

    expect(reader.shape(CustomerId)).toBe(id);
    expect(reader.shape(CustomerId.describe("Whose it is")).key).toBe(id.key);
    expect(reader.shape(CustomerId.meta({ title: "x" })).key).toBe(id.key);

    expect(
      reader.shape(CustomerId.describe("a").describe("b").optional()).key,
    ).toBe(id.key);

    // One more rule makes it something else, and so does another text.
    expect(reader.shape(CustomerId.min(1)).key).not.toBe(id.key);
    expect(reader.shape(z.string()).key).not.toBe(id.key);

    const Short = CustomerId.min(1);

    expect(reader.shape(Short.describe("x")).key).toBe(reader.shape(Short).key);
    expect(reader.shape(Short.max(5)).key).not.toBe(reader.shape(Short).key);
  });

  test("offers nothing that its schema does not take", () => {
    const trimmed = shape(z.string().trim().min(1).toLowerCase());

    if (trimmed.is !== "value") {
      throw new TypeError("A text is a value.");
    }

    for (const text of trimmed.readable({ ...hint, name: "It Is" })) {
      expect(text).toBe(String(text).trim().toLowerCase());
    }

    expect(trimmed.readable(hint)).toContain("it 1");
  });
});
