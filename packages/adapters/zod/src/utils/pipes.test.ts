import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = 20;

/** Zod wants the left side to have the type of the right one, and nobody in JavaScript asks for that. */
const join = (left: z.ZodType, right: z.ZodType) => z.pipe(left, right);

const getField = (value: unknown, name: string): unknown => {
  if (typeof value !== "object" || value === null) {
    return undefined;
  }

  return Reflect.get(value, name);
};

const listNames = (value: unknown) => {
  if (typeof value !== "object" || value === null) {
    return [];
  }

  return Object.keys(value);
};

const toDate = (text: string) => new Date(text);
const toLength = (text: string) => text.length;
const toList = (text: string) => text.split(",");

const isDate = (value: unknown) =>
  value instanceof Date && !Number.isNaN(value.getTime());

const isText = (value: unknown) => typeof value === "string";

const list = (it: z.ZodType) => {
  const Row = z.object({ id: z.string(), it });
  const faux = new Faux({ read: zod(), from: { Row } });

  const usual = Array.from(
    { length: SEEDS },
    (_, seed) => faux.scene({ seed }).make(Row).it,
  );

  const { make } = faux.scene();

  return [...usual, make.smallest(Row).it, make.largest(Row).it];
};

type Case = [it: z.ZodType, isRight: (value: unknown) => boolean];

const runCases = (cases: Record<string, Case>) => {
  for (const [name, [it, isRight]] of Object.entries(cases)) {
    test(name, () => {
      for (const value of list(it)) {
        expect(value).toSatisfy(isRight);
      }
    });
  }
};

describe("one transform after another", () => {
  runCases({
    "of an object with a transform in it": [
      z
        .object({ created: z.iso.datetime().transform(toDate) })
        .transform(({ created }) => ({ createdOn: created })),
      (value) => isDate(getField(value, "createdOn")),
    ],
    "of a number that was a text": [
      z
        .string()
        .transform(toLength)
        .transform((length) => length > 3),
      (value) => typeof value === "boolean",
    ],
    "of a text, once each": [
      z
        .string()
        .transform((text) => `a_${text}`)
        .transform((text) => `b_${text}`),
      (value) => /^b_a_(?!a_)/.test(String(value)),
    ],
    "of a boolean that was a text": [
      z
        .object({ isOn: z.stringbool() })
        .transform(({ isOn }) => ({ on: isOn })),
      (value) => typeof getField(value, "on") === "boolean",
    ],
    "of a list of dates": [
      z
        .array(z.iso.date().transform(toDate))
        .min(1)
        .transform((all) => all[0]),
      isDate,
    ],
    "and a type at the end": [
      z
        .literal("true")
        .transform(() => true)
        .pipe(z.boolean()),
      (value) => value === true,
    ],
  });
});

describe("a transform with a rule behind it", () => {
  runCases({
    "a date after a certain day": [
      z.iso
        .datetime()
        .transform(toDate)
        .refine((date) => date > new Date("2031-01-01T00:00:00Z")),
      (value) =>
        value instanceof Date && value > new Date("2031-01-01T00:00:00Z"),
    ],
    "a rule behind two of them": [
      z
        .string()
        .regex(/^\d+$/)
        .transform(Number)
        .transform((size) => size * 2)
        .refine((size) => size % 6 === 2 && size > 20),
      (value) => Number(value) % 6 === 2 && Number(value) > 20,
    ],
    "the first of a list": [
      z.array(z.string()).transform((all) => all[0]),
      isText,
    ],
  });
});

describe("a pipe keeps the rules of both sides", () => {
  runCases({
    "an enum and a text": [
      join(z.enum(["a", "b"]), z.string()),
      (value) => value === "a" || value === "b",
    ],
    "two enums": [
      join(z.enum(["a", "b", "c"]), z.enum(["b", "c", "d"])),
      (value) => value === "b" || value === "c",
    ],
    "two lists": [
      z.array(z.string()).min(4).pipe(z.array(z.string()).max(5)),
      (value) => Array.isArray(value) && value.length >= 4 && value.length < 6,
    ],
    "two numbers": [
      z.number().max(10).pipe(z.number().min(9)),
      (value) => Number(value) >= 9 && Number(value) <= 10,
    ],
    "two texts": [
      z.string().max(4).pipe(z.string().min(3)),
      (value) => /^.{3,4}$/.test(String(value)),
    ],
    "two objects": [
      z.object({ a: z.string().max(2) }).pipe(z.object({ a: z.string() })),
      (value) => String(getField(value, "a")).length <= 2,
    ],
    "an object that loses a field": [
      join(
        z.object({ a: z.string(), b: z.string() }),
        z.object({ a: z.string() }),
      ),
      (value) => getField(value, "b") === undefined,
    ],
    "a text that may be missing on the right only": [
      z.object({ a: join(z.string(), z.string().optional()) }),
      (value) => isText(getField(value, "a")),
    ],
    "an enum and a transform": [
      join(
        z.enum(["a", "b"]),
        z.string().transform((text) => text + text),
      ),
      (value) => value === "aa" || value === "bb",
    ],
    "a text that becomes a number": [
      join(z.string(), z.coerce.number().min(3).max(9)),
      (value) => Number(value) >= 3 && Number(value) <= 9,
    ],
    "an enum that becomes a number": [
      join(z.enum(["4", "7"]), z.coerce.number()),
      (value) => value === 4 || value === 7,
    ],
    "a field that becomes a number": [
      join(
        z.object({ port: z.string() }),
        z.object({ port: z.coerce.number().int() }),
      ),
      (value) => Number.isInteger(getField(value, "port")),
    ],
  });
});

describe("no text that is no number and no date", () => {
  const isNumber = (value: unknown) => Number.isFinite(value);

  runCases({
    "a number": [z.string().transform(Number), isNumber],
    "a date": [z.string().transform(toDate), isDate],
    "one of two": [
      z.union([z.string().transform(Number), z.number()]),
      isNumber,
    ],
    "in a list": [
      z.string().transform((text) => toList(text).map(Number)),
      (value) => Array.isArray(value) && value.every(isNumber),
    ],
    "in an object": [
      z.string().transform((text) => ({ size: Number(text) })),
      (value) => isNumber(getField(value, "size")),
    ],
  });
});

describe("a preprocess that takes something else than it gives", () => {
  runCases({
    "a list that was a text": [
      z.preprocess(
        (value) => toList(String(value)),
        z.array(z.string()).min(2),
      ),
      (value) => Array.isArray(value) && value.length >= 2,
    ],
    "an object that was a text": [
      z.preprocess(
        (value): unknown => JSON.parse(String(value)),
        z.object({ a: z.string() }),
      ),
      (value) => isText(getField(value, "a")),
    ],
    "a price in cents": [
      z.preprocess((value) => Number(value) * 100, z.int().min(100).max(900)),
      (value) => Number(value) >= 100 && Number(value) <= 900,
    ],
  });

  test("still has the words of Zod for a wrong one", () => {
    const Row = z.object({
      id: z.string(),
      tags: z.preprocess(toList, z.array(z.string())),
      size: z.preprocess((value) => value, z.number()),
    });

    const { problem } = zod();

    expect(problem(Row, { id: "1", tags: ["a"], size: 1 })).toBeNull();

    expect(problem(Row, { id: "1", tags: ["a"], size: "x" })).toBe(
      "size: Invalid input: expected number, received string",
    );

    expect(problem(Row.omit({ tags: true }), { id: "1", size: "x" })).toBe(
      "size: Invalid input: expected number, received string",
    );
  });
});

describe("one that holds itself", () => {
  type Reply = { text: string; replies: Reply[]; at: Date };

  const Reply = z.object({
    text: z.string(),
    get replies(): z.ZodType<Reply[]> {
      return z.array(Reply).max(5);
    },
    at: z.iso.datetime().transform(toDate),
  });

  test("has replies, also behind a field that knows of the change", () => {
    const Post = z.object({ id: z.string(), reply: Reply }).refine(() => true);

    const faux = new Faux({ read: zod(), from: { Post } });

    const counts = Array.from(
      { length: SEEDS },
      (_, seed) => faux.scene({ seed }).make(Post).reply.replies.length,
    );

    expect(Math.max(...counts)).toBeGreaterThan(0);
  });
});

describe("two that are one", () => {
  type Node = { a: string; next: Node | null };
  type Other = { b: string; next: Other | null };

  const First: z.ZodType<Node> = z.lazy(() =>
    z.object({ a: z.string(), next: First.nullable() }),
  );

  const Second: z.ZodType<Other> = z.lazy(() =>
    z.object({ b: z.string(), next: Second.nullable() }),
  );

  const Pair = z.tuple([z.string(), z.number()]);

  const cases = {
    "an object and a record": z
      .object({ a: z.string() })
      .and(z.record(z.string(), z.unknown())),
    "a record and an object": z
      .record(z.string(), z.unknown())
      .and(z.object({ a: z.string() })),
    "an object and anything": z.object({ a: z.string() }).and(z.unknown()),
    "anything and a list": z.any().and(z.array(z.string()).min(1)),
    "two numbers": z.number().min(5).and(z.number().max(6)),
    "two bigints": z.bigint().min(5n).and(z.bigint().max(6n)),
    "two texts": z.email().and(z.string().max(30).endsWith(".test")),
    "two tuples": Pair.and(z.tuple([z.string().max(3), z.number().max(5)])),
    "two that hold themselves": z.intersection(First, Second),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      for (const value of list(it)) {
        expect(it.safeParse(value).error).toBeUndefined();
      }
    });
  }

  test("an object that is a record, too, takes any other name", () => {
    const Texts = z.record(z.string(), z.string().max(9));
    const Named = z.object({ id: z.string(), name: z.string() });
    const from = { Left: Texts.and(Named), Right: Named.and(Texts) };

    for (const Row of Object.values(from)) {
      const { make } = new Faux({ read: zod(), from }).scene();
      const row = make(Row, { color: "red" });

      expect(row.color).toBe("red");
      expect(row.name).toMatch(/^(?:left|right) 1$/);
      expect(make(Row, row, { name: "Ada" }).color).toBe("red");
      expect(Object.keys(make(Row))).toEqual(["id", "name"]);
      expect(() => make(Row, { color: "turquoise blue" })).toThrow("color");
    }
  });

  test("a text and a number are nothing", () => {
    expect(() => list(z.string().and(z.number()))).toThrow("Nobody knows");
  });
});

describe("a pipe gives only what goes through both sides", () => {
  const text = z.string();
  const Both = z.object({ id: text, a: text, b: text });
  const One = z.object({ id: text, a: text });
  const Open = z.looseObject({ id: text, a: text });
  const Texts = z.record(text, text);

  const cases = {
    "a closed one and a smaller one": [join(Both, One), ["id", "a"]],
    "an open one and a closed one": [join(Open, One), ["id", "a"]],
    "a record and a closed one": [join(Texts, One), ["id", "a"]],
    "a closed one and an open one": [join(One, Open), ["id", "a"]],
    "a closed one and a record": [join(One, Texts), ["id", "a"]],
    "an open one and a larger one": [join(Open, Both), ["id", "a", "b"]],
    "a larger one and an open one": [join(Both, Open), ["id", "a", "b"]],
  } satisfies Record<string, [z.ZodType, string[]]>;

  const given = { id: "1", a: "1", b: "1", more: "1" };

  for (const [name, [Row, names]] of Object.entries(cases)) {
    test(name, () => {
      const { make } = new Faux({ read: zod(), from: { Row } }).scene();
      const real = Row.parse(given);

      expect(listNames(real)).toEqual(names);
      expect(listNames(make(Row))).toEqual(names);
      expect(() => make(Row, { more: "x" })).toThrow('no field "more"');
    });
  }

  test("and only what an open one takes under another name", () => {
    const Row = join(
      z.object({ id: text, name: text.optional(), size: z.int() }),
      z.object({ id: text }).catchall(z.number().min(1).max(5)),
    );

    const faux = new Faux({ read: zod(), from: { Row } });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = faux.scene({ seed });

      for (const row of [make(Row), make.smallest(Row), make.largest(Row)]) {
        expect(Row.safeParse(row).error).toBeUndefined();
        expect(listNames(row)).toEqual(["id", "size"]);
      }
    }
  });

  test("and an id is still the id of somebody", () => {
    const CustomerId = z.string();
    const Customer = z.object({ id: CustomerId, name: text });

    const Row = join(
      z.object({ id: text, customerId: CustomerId }),
      z.looseObject({ id: text }),
    );

    const faux = new Faux({ read: zod(), from: { CustomerId, Customer, Row } });
    const { make, made } = faux.scene();
    const row = make(Row);
    const [customer] = made(Customer);

    expect(row).toMatchObject({ customerId: customer?.id });
    expect(made(Customer)).toHaveLength(1);
  });

  test("and any name where both are open", () => {
    const Row = join(Open, Texts);
    const { make } = new Faux({ read: zod(), from: { Row } }).scene();

    expect(Row.parse(given)).toHaveProperty("more");
    expect(make(Row, { more: "x" })).toHaveProperty("more", "x");
  });
});
