import { readFileSync } from "node:fs";
import { about, Faux } from "@priemskiyyy/faux";
import { sweep, testReader } from "@priemskiyyy/faux/testing";
import { kinds, oneWayKinds, unknownKinds } from "src/utils/kinds.fixture";
import { samples } from "src/utils/samples.fixture";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";
import * as mini from "zod/v4-mini";

/** One schema inside of a row, where most schemas are. */
const wrap = (it: z.ZodType) => z.object({ id: z.string(), it });

const listIn = (one: unknown): unknown[] => {
  if (one instanceof Map) {
    return Array.from(one).flat();
  }

  if (one instanceof Set) {
    return Array.from(one);
  }

  return Object.values(one ?? {});
};

const createScene = (from: Record<string, z.ZodType>, seed = 1) =>
  new Faux({ read: zod(), from }).scene({ seed });

describe("the shared suite", () => {
  testReader({ test, read: zod(), samples });
});

/** Every type that Zod knows. A new one does not compile until it stands here, and does not pass until it is in one of the two lists. `false` is for those that no schema has: `int` is a number, and the oldest Zod has no schema for a function. */
const types = {
  any: true,
  array: true,
  bigint: true,
  boolean: true,
  catch: true,
  custom: true,
  date: true,
  default: true,
  enum: true,
  file: true,
  function: false,
  int: false,
  intersection: true,
  lazy: true,
  literal: true,
  map: true,
  nan: true,
  never: true,
  nonoptional: true,
  null: true,
  nullable: true,
  number: true,
  object: true,
  optional: true,
  pipe: true,
  prefault: true,
  promise: true,
  readonly: true,
  record: true,
  set: true,
  string: true,
  success: true,
  symbol: true,
  template_literal: true,
  transform: true,
  tuple: true,
  undefined: true,
  union: true,
  unknown: true,
  void: true,
} satisfies Record<z.core.$ZodTypeDef["type"], boolean>;

const listTypes = (schema: object) => {
  if (!(schema instanceof z.core.$ZodType)) {
    return [];
  }

  const { def } = schema._zod;

  const inner = Object.values(def).flatMap((one: unknown) => {
    if (!(one instanceof z.core.$ZodType)) {
      return [];
    }

    return [one._zod.def.type];
  });

  return [def.type, ...inner];
};

describe("every kind", () => {
  test("that Zod has is there", () => {
    const all = Object.values({ ...kinds, ...unknownKinds }).flatMap(listTypes);

    const missing = Object.entries(types).flatMap(([type, isThere]) => {
      if (!isThere || all.some((one) => one === type)) {
        return [];
      }

      return [type];
    });

    expect(missing).toEqual([]);
  });

  sweep({
    test,
    faux: new Faux({ read: zod() }),
    from: Object.fromEntries(
      Object.entries(kinds).map(([name, it]) => [name, wrap(it)]),
    ),
  });

  test("alone, without anything around it", () => {
    for (const [name, it] of Object.entries(kinds)) {
      const { make } = createScene({});

      const fakes: unknown[] = [make(it), make.smallest(it), make.largest(it)];

      for (const one of fakes) {
        // What a transform gives out does not go in again.
        const { error } = oneWayKinds.has(name) ? {} : it.safeParse(one);

        expect(error, name).toBeUndefined();
      }
    }
  });
});

describe("what nobody can guess", () => {
  test("is what the docs say", () => {
    const page = readFileSync(
      new URL("../../../../../docs/kinds.md", import.meta.url),
      "utf8",
    );

    const [, list = ""] = page.split("\nZod:\n");
    const [ours = ""] = list.split(/\n{2}(?!-)/);

    expect(ours.trim().split("\n")).toEqual(
      Object.keys(unknownKinds).map((kind) => `- ${kind}`),
    );
  });

  for (const [name, it] of Object.entries(unknownKinds)) {
    test(`${name} is asked for`, () => {
      const Place = wrap(it);

      expect(() => createScene({ Place }).make(Place)).toThrow(
        // The oldest Zod has no schema for a function, only a maker of functions.
        /Nobody knows a value for place\.it|its schema takes|not a schema/,
      );
    });
  }
});

test("readable, and different for each one", () => {
  const One = z.object({
    id: z.string(),
    customer: kinds.prefix,
    file: kinds.suffix,
    late: kinds.late,
    early: kinds.early,
    website: kinds.url,
    email: kinds.email,
  });

  const { make } = createScene({ One });
  const many = make.many(One, 9);

  expect(many[0]).toMatchObject({
    customer: "cus_1",
    file: "1.png",
    website: "https://example.test/1",
    email: "person1@example.test",
  });

  for (const pick of [
    (one: z.infer<typeof One>) => one.customer,
    (one: z.infer<typeof One>) => one.file,
    (one: z.infer<typeof One>) => `${one.late.getTime()}`,
    (one: z.infer<typeof One>) => `${one.early.getTime()}`,
  ]) {
    expect(new Set(many.map(pick)).size).toBe(9);
  }
});

test("numbers go to their limits, and in between", () => {
  const Numbers = z.object({
    id: z.string(),
    stars: z.number().int().gt(0).lt(6),
    steps: kinds.steps,
    cents: kinds.cents,
    temperature: z.number().max(-1),
  });

  const { make } = createScene({ Numbers });
  const many = make.many(Numbers, 60);

  expect(new Set(many.map(({ steps }) => steps))).toEqual(
    new Set([5, 10, 15, 20]),
  );

  expect(make.smallest(Numbers)).toMatchObject({
    stars: 1,
    steps: 5,
    cents: 0.5,
  });

  expect(make.largest(Numbers)).toMatchObject({
    stars: 5,
    steps: 20,
    cents: 1.5,
    temperature: -1,
  });
});

test("fields of a record, parts of a tuple", () => {
  const Place = z.object({
    id: z.string(),
    at: z.tuple([z.number().min(-90).max(90), z.string()]),
    opens: z.record(z.enum(["MON", "TUE"]), z.number().int().min(1)),
    extra: z.record(z.string(), z.number()),
  });

  const { make } = createScene({ Place });

  expect(Object.keys(make(Place).opens)).toEqual(["MON", "TUE"]);

  expect(
    make(Place, { at: [5, "x"], opens: { MON: 9 }, extra: { a: 1 } }),
  ).toMatchObject({ at: [5, "x"], opens: { MON: 9 }, extra: { a: 1 } });
});

describe("one that changes its value, wherever it is", () => {
  const Size = z.string().transform((text) => text.length);
  const Text = z.string();
  const isSize = (one: unknown) => typeof one === "number";

  const places: Record<string, [z.ZodType, (one: unknown) => unknown[]]> = {
    itself: [Size, (one) => [one]],
    object: [z.object({ size: Size }), listIn],
    "object in an object": [
      z.object({ in: z.object({ size: Size }) }),
      (one) => listIn(one).flatMap(listIn),
    ],
    pipe: [Size.pipe(z.number()), (one) => [one]],
    lazy: [z.lazy(() => Size), (one) => [one]],
    union: [z.union([Size, Size]), (one) => [one]],
    "last of a union": [z.union([z.never(), Size]), (one) => [one]],
    "left of an intersection": [
      z.object({ size: Size }).and(z.object({})),
      listIn,
    ],
    "right of an intersection": [
      z.object({}).and(z.object({ size: Size })),
      listIn,
    ],
    tuple: [z.tuple([Size]), listIn],
    "tuple with a rest": [z.tuple([Size], Text), (one) => [listIn(one)[0]]],
    "rest of a tuple": [
      z.tuple([Text], Size).refine((all) => all.length > 1),
      (one) => listIn(one).slice(1),
    ],
    array: [z.array(Size).min(1), listIn],
    "record of an enum": [z.record(z.enum(["A"]), Size), listIn],
    record: [
      z.record(Text, Size).refine((value) => Object.keys(value).length > 0),
      listIn,
    ],
    "value of a map": [
      z.map(Text, Size).check(z.minSize(1)),
      (one) => listIn(one).slice(1, 2),
    ],
    "key of a map": [
      z.map(Size, Text).check(z.minSize(1)),
      (one) => listIn(one).slice(0, 1),
    ],
    set: [z.set(Size).min(1), listIn],
    nullable: [Size.nullable().refine((one) => one !== null), (one) => [one]],
    default: [Size.default(5), (one) => [one]],
    prefault: [Size.prefault("five"), (one) => [one]],
    readonly: [z.object({ size: Size }).readonly(), listIn],
    catch: [Size.catch(5), (one) => [one]],
    nonoptional: [Size.optional().nonoptional(), (one) => [one]],
  };

  for (const [name, [it, pick]] of Object.entries(places)) {
    test(name, () => {
      const Place = wrap(it);
      const { make } = createScene({ Place });

      for (const { it: one } of make.many(Place, 20)) {
        const sizes = pick(one);

        expect(sizes.length).toBeGreaterThan(0);
        expect(sizes.every(isSize), JSON.stringify(one)).toBe(true);
      }
    });
  }
});

describe("a rule over parts that change", () => {
  const Moment = z.iso.datetime().transform((text) => new Date(text));
  const Size = z.string().transform((text) => text.length);

  test("holds for what comes out", () => {
    const Stay = z.object({
      id: z.string(),
      nights: z
        .object({ from: Moment, to: Moment })
        .refine(({ from, to }) => from < to),
      names: z
        .array(z.string().transform((text) => text.toUpperCase()))
        .min(2)
        .refine((all) => new Set(all).size === all.length),
      either: z
        .union([z.object({ size: Size }), z.null()])
        .refine((one) => one !== null),
      isLong: Size.refine((size) => size > 3),
    });

    const { make } = createScene({ Stay });

    for (const { nights, names, either, isLong } of make.many(Stay, 50)) {
      expect(nights.from.getTime()).toBeLessThan(nights.to.getTime());
      expect(new Set(names).size).toBe(names.length);
      expect(either).not.toBeNull();
      expect(isLong).toBeGreaterThan(3);
    }
  });

  test("is asked of what you say, too", () => {
    const Stay = z.object({
      id: z.string(),
      nights: z
        .object({ from: Moment, to: Moment })
        .refine(({ from, to }) => from < to),
      size: Size.refine((size) => size > 3),
      both: z.object({ a: Size }).and(z.object({ b: Size })),
    });

    const day = new Date(0);
    const { make } = createScene({ Stay });

    expect(() => make(Stay, { nights: { from: day, to: day } })).toThrow(
      "nights: Breaks a rule of its own",
    );

    expect(() => make(Stay, { size: 2 })).toThrow("size: Not a right value");
    expect(make(Stay, { size: 4 }).size).toBe(4);
    expect(make(Stay, { both: { a: 1, b: 2 } }).both).toEqual({ a: 1, b: 2 });
  });

  test("goes over the whole, too", () => {
    const Stay = z
      .object({ id: z.string(), from: Moment, to: Moment })
      .refine(({ from, to }) => from < to);

    for (const { from, to } of createScene({ Stay }).make.many(Stay, 50)) {
      expect(from.getTime()).toBeLessThan(to.getTime());
    }
  });

  test("and what is free takes what you say", () => {
    const Free = z.object({
      id: z.string(),
      record: z.record(z.string(), Size),
      set: z.set(Size).max(2),
      map: z.map(z.string(), Size),
    });

    const { make } = createScene({ Free });

    const said = {
      record: { a: 5 },
      set: new Set([1, 2]),
      map: new Map([["a", 5]]),
    };

    expect(make(Free, said)).toMatchObject(said);

    expect(() => make(Free, { set: new Set([1, 2, 3]) })).toThrow("set");
  });

  test("one that has to be there is never left out", () => {
    const One = z.object({
      id: z.string(),
      size: Size.optional().refine((size) => size !== undefined),
    });

    for (const { size } of createScene({ One }).make.many(One, 20)) {
      expect(size).toBeTypeOf("number");
    }
  });
});

test("a text that turns into something gives a useful one", () => {
  const Query = z.object({
    id: z.string(),
    page: z.string().transform(Number),
    since: z.string().transform((text) => new Date(text)),
    size: z.string().transform((text) => Number.parseInt(text, 10)),
    filter: z.string().transform((text): unknown => JSON.parse(text)),
  });

  for (const query of createScene({ Query }).make.many(Query, 20)) {
    expect(query.page).toBeGreaterThanOrEqual(0);
    expect(query.since.getTime()).toBeGreaterThan(0);
    expect(query.size).toBeGreaterThanOrEqual(0);
    expect(typeof query.filter).toBe("number");
  }
});

describe("a rule is met where it stands, and not by making the whole again", () => {
  const letters = z.enum(["A", "B", "C", "D", "E", "F", "G", "H"]);

  const rules = {
    "on an enum": letters.refine((letter) => letter === "G"),
    "on one that may be null": letters
      .nullable()
      .refine((letter) => letter === "G"),
    "on one that may be missing": letters
      .optional()
      .refine((letter) => letter === "G"),
    "on a union": z
      .union([
        z.object({ is: z.literal("A"), size: z.int() }),
        z.object({ is: z.literal("B"), name: z.string() }),
        z.object({ is: z.literal("C"), day: z.date() }),
      ])
      .refine((one) => one.is === "C"),
    "on a union with an enum inside": z
      .union([
        z.object({ is: letters, size: z.int() }),
        z.object({ is: z.literal("X"), name: z.string() }),
      ])
      .refine((one) => one.is === "G"),
    "on a list that may be missing": z
      .array(z.string())
      .optional()
      .refine((all) => all?.length === 2),
    "on one behind z.lazy()": z
      .lazy(() => letters)
      .refine((letter) => letter === "G"),
  };

  for (const [name, it] of Object.entries(rules)) {
    test(name, () => {
      let asked = 0;

      const Box = z.object({ id: z.string(), it }).refine(() => {
        asked += 1;

        return true;
      });

      for (let seed = 0; seed < 30; seed += 1) {
        const { make } = createScene({ Box }, seed);

        for (const box of [make(Box), make.smallest(Box), make.largest(Box)]) {
          expect(it.safeParse(box.it).success).toBe(true);
        }
      }

      // The part asks for the whole once, and in the end the whole does.
      expect(asked).toBeLessThan(30 * 3 * 3);
    });
  }
});

describe("one that changes its value", () => {
  const Form = z.object({
    id: z.string(),
    size: z.string().transform((text) => text.length),
    at: z.iso.datetime().transform((text) => new Date(text)),
    isOpen: z.stringbool(),
    lines: z
      .array(z.object({ price: z.number().min(1).max(5) }))
      .min(1)
      .max(3),
  });

  const { make } = createScene({ Form });

  test("gives what comes out", () => {
    const form = make(Form);

    expect(form.size).toBeTypeOf("number");
    expect(form.at).toBeInstanceOf(Date);
    expect(form.isOpen).toBeTypeOf("boolean");
  });

  test("trusts what you say, and checks all the rest", () => {
    expect(make(Form, { size: 7, lines: [{ price: 2 }] })).toMatchObject({
      size: 7,
      lines: [{ price: 2 }],
    });

    expect(() => make(Form, { lines: [{ price: 9 }] })).toThrow(
      "lines.0.price",
    );

    expect(() => make(Form, { lines: [] })).toThrow("right length");
  });

  test("is still a list of the right length", () => {
    const Sizes = z.object({
      id: z.string(),
      sizes: z
        .array(z.string().transform((text) => text.length))
        .min(2)
        .max(3),
    });

    const { make } = createScene({ Sizes });

    expect(make(Sizes).sizes.length).toBeGreaterThan(1);
    expect(() => make(Sizes, { sizes: [1] })).toThrow("right length");
    expect(() => make(Sizes, { sizes: [1, 2, 3, 4] })).toThrow("right length");
  });

  test("a codec, too", () => {
    // The oldest Zod has none.
    if (!("codec" in z)) {
      return;
    }

    const One = z.object({
      id: z.string(),
      at: z.codec(z.iso.datetime(), z.date(), {
        decode: (text) => new Date(text),
        encode: (date) => date.toISOString(),
      }),
      price: z.codec(z.string(), z.number().min(5).max(9), {
        decode: (text) => Number.parseFloat(text),
        encode: (price) => `${price}`,
      }),
    });

    const { make } = createScene({ One });

    for (const { at, price } of make.many(One, 30)) {
      expect(at).toBeInstanceOf(Date);
      expect(price).toBeGreaterThanOrEqual(5);
      expect(price).toBeLessThanOrEqual(9);
    }

    expect(() => make(One, { price: 3 })).toThrow("price");
  });
});

test("the name in its own metadata counts, too", () => {
  const One = z.object({ id: z.string() }).meta({ id: "Parcel" });

  expect(createScene({}).make(One).id).toBe("parcel-1");
});

test("Zod Mini", () => {
  const CustomerId = mini.string();
  const Customer = mini.object({ id: CustomerId, name: mini.string() });

  const Order = mini.object({
    id: mini.string(),
    customerId: CustomerId,
    lines: mini.array(mini.string()).check(mini.minLength(2)),
    note: mini.optional(mini.string()),
  });

  const { make, made } = new Faux({
    read: zod(),
    from: { CustomerId, Customer, Order },
  }).scene();

  const order = make(Order);

  expect(made(Customer).map(({ id }) => id)).toEqual([order.customerId]);
  expect(order.lines.length).toBeGreaterThan(1);
});

test("a schema of Zod 3 is not read", () => {
  const old = { _def: { typeName: "ZodString" }, parse: () => "x" };

  expect(zod().reads(old)).toBe(false);
  expect(() => zod().shape(old)).toThrow("not a schema of Zod 4");
});

test("what about says goes before every guess", () => {
  const site = z.instanceof(URL);
  const Place = z.object({ id: z.string(), site });

  const { make } = new Faux({
    read: zod(),
    from: { Place },
    about: [about(site, { value: () => new URL("https://acme.test") })],
  }).scene();

  expect(make(Place).site.host).toBe("acme.test");
});
