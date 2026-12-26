import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { createShop } from "src/sample/createShop";
import { Order, Review } from "src/sample/shop";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

test("the same again, alone or after others", () => {
  const faux = createShop();
  const scene = faux.scene();
  const alone = createShop().scene().make(Order);

  scene.make(Review);

  expect(faux.scene().make(Order)).toEqual(alone);
  expect(faux.scene({ seed: 2 }).make(Order)).not.toEqual(alone);
});

test("the seed of the Faux is the seed of its scenes", () => {
  const Dice = z.object({ id: z.string(), sides: z.number().int().max(1000) });
  const one = new Faux({ read: zod(), from: { Dice }, seed: 7 });
  const other = new Faux({ read: zod(), from: { Dice } });

  expect(one.scene().make(Dice)).toEqual(other.scene({ seed: 7 }).make(Dice));
});

test("one more field changes no other", () => {
  const Price = z.number().int();

  const fields = {
    id: z.string(),
    price: Price,
    a: z.string().optional(),
    b: z.number().optional(),
    c: z.array(z.boolean()),
    d: z.enum(["X", "Y", "Z"]),
  };

  const about = [
    {
      schema: Price,
      value: ({ number }: { number: (from: number, to: number) => number }) =>
        number(1, 9000),
    },
  ];

  const Lamp = z.object(fields);

  const More = z.object({
    early: z.string().optional(),
    other: Price,
    ...fields,
    late: Price.optional(),
  });

  for (let seed = 0; seed < 30; seed += 1) {
    const lamp = new Faux({ read: zod(), from: { Lamp }, about })
      .scene({ seed })
      .make(Lamp);

    const { early, other, late, ...rest } = new Faux({
      read: zod(),
      from: { Lamp: More },
      about,
    })
      .scene({ seed })
      .make(More);

    expect(rest).toEqual(lamp);
    expect([early, other, late]).toHaveLength(3);
  }
});

describe("one more field changes no other, also where only a clue meets the rule", () => {
  const id = z.string();
  const HOUR = 3_600_000;

  const isSmall = ({ min, max }: { min: number; max: number }) =>
    min < max && max - min <= 10;

  const isShort = ({ from, to }: { from: Date; to: Date }) =>
    from < to && to.getTime() - from.getTime() <= 8 * HOUR;

  const pairs = {
    "a number between two": {
      Few: z.object({ id, min: z.int(), max: z.int() }).refine(isSmall),
      More: z
        .object({ id, min: z.int(), step: z.int(), max: z.int() })
        .refine(isSmall),
    },
    "a date between two": {
      Few: z.object({ id, from: z.date(), to: z.date() }).refine(isShort),
      More: z
        .object({ id, from: z.date(), createdAt: z.date(), to: z.date() })
        .refine(isShort),
    },
    "a date before two": {
      Few: z.object({ id, from: z.date(), to: z.date() }).refine(isShort),
      More: z
        .object({ id, createdAt: z.date(), from: z.date(), to: z.date() })
        .refine(isShort),
    },
  };

  const makeSlot = (Slot: z.ZodType<object>, seed: number) =>
    new Faux({ read: zod(), from: { Slot } }).scene({ seed }).make(Slot);

  for (const [name, { Few, More }] of Object.entries(pairs)) {
    test(name, () => {
      for (let seed = 0; seed < 50; seed += 1) {
        expect(makeSlot(More, seed)).toMatchObject(makeSlot(Few, seed));
      }
    });
  }

  test("a list of the same parts before another one", () => {
    const Slot = z
      .object({ page: z.int(), next: z.int() })
      .refine(({ page, next }) => next === page + 1);

    const slots = z.array(Slot).length(6);
    const Few = z.object({ id, slots });
    const More = z.object({ id, breaks: slots, slots });

    for (let seed = 0; seed < 50; seed += 1) {
      expect(makeSlot(More, seed)).toMatchObject(makeSlot(Few, seed));
    }
  });

  test("and what the rule is not about stays, also next to one that is worked out", () => {
    const Free = z.object({
      id,
      note: z.string(),
      tags: z.array(z.string()),
      from: z.date(),
      to: z.date(),
      label: z.string(),
    });

    const Strict = Free.refine(isShort);

    const makeEvent = (Event: typeof Free, seed: number) =>
      new Faux({
        read: zod(),
        from: { Event },
        about: [about(Event, { fields: { label: ({ note }) => `${note}!` } })],
      })
        .scene({ seed })
        .make(Event);

    for (let seed = 0; seed < 20; seed += 1) {
      const { to: _, ...free } = makeEvent(Free, seed);

      expect(makeEvent(Strict, seed)).toMatchObject(free);
    }
  });
});
