import { Faux } from "@priemskiyyy/faux";
import type { Reader, Shape } from "@priemskiyyy/faux";
import { sweep, testReader } from "@priemskiyyy/faux/testing";
import type { Test } from "@priemskiyyy/faux/testing";
import { samples } from "src/utils/samples.fixture";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const catchError = (run: () => unknown): unknown => {
  try {
    run();

    return null;
  } catch (error) {
    return error;
  }
};

const listFailed = (
  run: (test: Test) => void,
  sort: <One>(tests: One[]) => One[] = (tests) => tests,
) => {
  const tests: { name: string; body: () => unknown }[] = [];

  run((name, body) => tests.push({ name, body }));

  return sort(tests).flatMap(({ name, body }) => {
    const error = catchError(body);

    if (error === null) {
      return [];
    }

    return [name];
  });
};

type ValueShape = Extract<Shape, { is: "value" }>;

const change = (
  shape: Shape,
  changeOne: (value: ValueShape) => Partial<ValueShape>,
): Shape => {
  if (shape.is === "value") {
    return { ...shape, ...changeOne(shape) };
  }

  if (shape.is === "union") {
    return {
      ...shape,
      of: shape.of.map((one) => change(one, changeOne)),
    };
  }

  return shape;
};

const changeFields = (
  changeOne: (shape: Shape, name: string) => Shape,
): Partial<Reader> => {
  const reader = zod();

  const read = (shape: Shape): Shape => {
    if (shape.is === "object") {
      return {
        key: shape.key,
        is: "object",
        fits: shape.fits,
        get fields() {
          return shape.fields.map((field) => ({
            ...field,
            shape: read(changeOne(field.shape, field.name)),
          }));
        },
      };
    }

    if (shape.is === "list") {
      return { ...shape, of: read(shape.of) };
    }

    return shape;
  };

  return { shape: (schema) => read(reader.shape(schema)) };
};

const wrong: Record<string, Partial<Reader>> = {
  "reads everything": { reads: () => true },
  "reads nothing": { reads: () => false },
  "finds nothing wrong": { problem: () => null },
  "finds everything wrong": { problem: () => "wrong" },
  "makes a new key each time": {
    shape: (schema) => ({ ...zod().shape(schema), key: {} }),
  },
  "does not know the smallest and the largest": changeFields((shape) =>
    change(shape, () => ({ smallest: () => [], largest: () => [] })),
  ),
  "says nothing readable": changeFields((shape) =>
    change(shape, () => ({ readable: () => [] })),
  ),
  "never gives null": changeFields((shape) => {
    if (shape.is !== "union") {
      return shape;
    }

    return {
      ...shape,
      of: shape.of.filter((one) => one.is !== "literal" || one.value !== null),
    };
  }),
  "knows one value of an enum only": changeFields((shape, name) => {
    if (shape.is !== "union" || name !== "kind") {
      return shape;
    }

    return { ...shape, of: shape.of.slice(0, 1) };
  }),
  "does not know how long a list is": changeFields((shape) => {
    if (shape.is !== "list") {
      return shape;
    }

    return { ...shape, least: 0, most: null };
  }),
  "gives each text a key of its own": changeFields((shape) =>
    change(shape, () => ({ key: {} })),
  ),
};

describe("testReader", () => {
  test("a right reader passes, also with everything passed on", () => {
    const read = { ...zod(), ...changeFields((shape) => shape) };

    expect(listFailed((test) => testReader({ test, read, samples }))).toEqual(
      [],
    );
  });

  test("a right reader passes in any order, because some runners shuffle", () => {
    expect(
      listFailed(
        (test) => testReader({ test, read: zod(), samples }),
        (tests) => [...tests].reverse(),
      ),
    ).toEqual([]);
  });

  for (const [name, one] of Object.entries(wrong)) {
    test(`notices a reader that ${name}`, () => {
      const read = { ...zod(), ...one };

      const pass = () => {
        expect(
          listFailed((test) => testReader({ test, read, samples })),
        ).toEqual([]);
      };

      // Some are so wrong that not even the first test begins.
      expect(pass).toThrow();
    });
  }
});

describe("sweep", () => {
  const sweepAll = (from: object, others: object = {}) =>
    listFailed((test) => {
      sweep({
        test,
        faux: new Faux({ read: zod(), from: { ...from, ...others } }),
        from,
      });
    });

  const Right = z.object({ id: z.string(), size: z.int() });

  test("asks for each schema once, and passes over the rest", () => {
    const names: string[] = [];
    const Level = { Low: "low" };
    const toText = () => "text";
    const from = { Right, Small: Right.shape.size, Level, toText, LIMIT: 5 };

    sweep({
      test: (name) => names.push(name),
      faux: new Faux({ read: zod(), from }),
      from,
    });

    expect(names).toEqual([
      "Right is always valid, and the same on every run",
      "Small is always valid, and the same on every run",
    ]);
  });

  test("notices a schema that nobody can guess, and no other", () => {
    class Money {
      amount = 5;
    }

    const Price = z.object({ id: z.string(), of: z.instanceof(Money) });

    expect(sweepAll({ Right, Price })).toEqual([
      "Price is always valid, and the same on every run",
    ]);
  });

  test("notices a schema that gives something else each time", () => {
    const Random = z.string().transform(() => Math.random());

    expect(sweepAll({ Right, Random })).toEqual([
      "Random is always valid, and the same on every run",
    ]);
  });

  test("notices a rule that only some seeds meet", () => {
    let asked = 0;

    const Rare = z.object({ id: z.string() }).refine(() => {
      asked += 1;

      return asked < 100;
    });

    expect(sweepAll({ Right, Rare })).toEqual([
      "Rare is always valid, and the same on every run",
    ]);
  });

  test("a package without a schema is a mistake, and no green test", () => {
    expect(() => sweepAll({ LIMIT: 5 })).toThrow(
      "There is no schema to sweep. Pass the module itself",
    );
  });
});
