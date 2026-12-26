import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod/v4";

const read = zod();
/** More than enough for each of these, also on a slow machine that does ten things at once. Without an end they take minutes. */
const SECONDS = 12;

const countObjects = (value: unknown): number => {
  if (typeof value !== "object" || value === null) {
    return 0;
  }

  return Object.values(value).reduce(
    (sum: number, one: unknown) => sum + countObjects(one),
    1,
  );
};

describe("what holds itself in many ways", () => {
  const Block = z.object({
    text: z.string(),
    get children() {
      return z.array(Block);
    },
    get next() {
      return Block.nullable();
    },
    get aside() {
      return Aside.optional();
    },
  });

  const Aside = z.object({
    title: z.string(),
    get blocks() {
      return z.array(Block);
    },
    get other() {
      return Aside.nullable();
    },
    get list() {
      return List.optional();
    },
  });

  const List = z.object({
    get items() {
      return z.array(z.union([Block, Aside]));
    },
    get parent() {
      return List.nullable();
    },
  });

  test("stays as small as somebody can read", () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const { make } = new Faux({ read }).scene({ seed });

      expect(countObjects(make(Block))).toBeLessThan(500);
      expect(countObjects(make.smallest(Block))).toBeLessThan(5);
      expect(countObjects(make.largest(Block))).toBeLessThan(5000);
    }
  });
});

test(
  "a state that says last which one it is, inside of itself",
  () => {
    const Rule = z.discriminatedUnion("is", [
      z.object({
        get left() {
          return Rule;
        },
        get right() {
          return Rule;
        },
        is: z.literal("AND"),
      }),
      z.object({
        get left() {
          return Rule;
        },
        get right() {
          return Rule;
        },
        is: z.literal("OR"),
      }),
      z.object({ value: z.string(), is: z.literal("LEAF") }),
    ]);

    type Rule = z.output<typeof Rule>;

    const nest = (depth: number): Rule => {
      if (depth === 0) {
        return { value: "a", is: "LEAF" };
      }

      return {
        left: nest(depth - 1),
        right: { value: "b", is: "LEAF" },
        is: "OR",
      };
    };

    const { make } = new Faux({ read }).scene();
    const said = nest(20);

    expect(make(Rule, said)).toEqual(said);
  },
  SECONDS * 1000,
);

test(
  "fifteen hundred lines that you say, and a rule that only a late try meets",
  () => {
    const Line = z.object({
      product: z.string(),
      code: z.string(),
      price: z.int(),
      count: z.int(),
    });

    const Order = z
      .object({ id: z.string(), best: z.string(), lines: z.array(Line) })
      .refine(({ best, lines }) => lines.some(({ code }) => code === best));

    const lines = Array.from({ length: 1500 }, (_, at) => ({
      code: `c${at}`,
      price: at,
    }));

    const { make } = new Faux({ read, from: { Order } }).scene();

    expect(lines.map(({ code }) => code)).toContain(
      make(Order, { lines }).best,
    );
  },
  SECONDS * 1000,
);

test(
  "a thousand ids that nobody can read take no longer than others",
  () => {
    const ids = {
      nanoid: z.nanoid(),
      ulid: z.ulid(),
      hex: z.string().regex(/^[0-9a-f]{24}$/),
      stripe: z.string().regex(/^cus_[A-Za-z0-9]{14}$/),
    };

    for (const id of Object.values(ids)) {
      const User = z.object({ id, name: z.string() });
      const users = new Faux({ read }).scene().make.many(User, 1000);

      expect(new Set(users.map((one) => one.id)).size).toBe(1000);
    }
  },
  SECONDS * 1000,
);

test("an id that nobody can read is not looked for a hundred times", () => {
  const pattern = /^[0-9a-f]{24}$/;
  const tried = vi.spyOn(pattern, "test");
  const User = z.object({ id: z.string().regex(pattern), name: z.string() });

  new Faux({ read }).scene().make.many(User, 100);

  // About 50 texts for each of them, and thousands if nobody gave up. A fast machine hides that from a clock.
  expect(tried.mock.calls.length).toBeLessThan(100 * 100);
});

test(
  "ten thousand of a kind, and each of them leads to somebody",
  () => {
    const CustomerId = z.string().brand("CustomerId");
    const Customer = z.object({ id: CustomerId, name: z.string() });
    const Order = z.object({ id: z.string(), customerId: CustomerId });

    const { make, made } = new Faux({
      read,
      from: { CustomerId, Customer, Order },
    }).scene();

    for (const customer of make.many(Customer, 5000)) {
      make(Order, { customerId: customer.id });
      made(Customer).at(-1);
    }

    expect(made(Order)).toHaveLength(5000);
  },
  SECONDS * 1000,
);

test(
  "four that need each other, each of them hard to make, and nobody can make the first: it says so soon",
  () => {
    const kinds = Array.from({ length: 24 }, (_, at) => `KIND_${at}`);
    const kind = z.enum(kinds);

    const Street = z
      .object({ id: z.string(), kind })
      .refine((one) => one.kind === "KIND_3");

    const House = z
      .object({ id: z.string(), kind, street: Street })
      .refine((one) => one.kind === "KIND_5");

    const Flat = z
      .object({ id: z.string(), kind, house: House })
      .refine((one) => one.kind === "KIND_7");

    const Tenant = z
      .object({ id: z.string(), kind, flat: Flat })
      .refine(() => false);

    const from = { Street, House, Flat, Tenant };
    const { make, made } = new Faux({ read, from }).scene();

    expect(() => make(Tenant)).toThrow("tenant");
    expect(made(Street)).toEqual([]);
  },
  SECONDS * 1000,
);

test(
  "a union of two hundred states, each with a field of its own",
  () => {
    const EventId = z.string().brand("EventId");
    const kinds = Array.from({ length: 30 }, (_, at) => `KIND_${at}`);

    const toState = (at: number) =>
      z.object({
        id: EventId,
        type: z.literal(`TYPE_${at}`),
        title: z.string(),
        kind: z.enum(kinds),
        size: z.int(),
        isOpen: z.boolean(),
        [`own${at}`]: z.string(),
      });

    const Event = z.union(Array.from({ length: 200 }, (_, at) => toState(at)));
    const Entry = z.object({ id: z.string(), event: Event });
    const faux = new Faux({ read, from: { EventId, Event, Entry } });

    for (let seed = 0; seed < 5; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { event } = make(Entry);

      expect(made(Event)).toEqual([event]);
    }
  },
  SECONDS * 1000,
);
