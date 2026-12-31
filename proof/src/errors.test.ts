import { about, Faux, FauxError } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { createShop } from "src/sample/createShop";
import { Order } from "src/sample/shop";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod/v4";

const faux = createShop();

let { make, made } = faux.scene();

beforeEach(() => {
  ({ make, made } = faux.scene());
});

/** What somebody can write who does not use TypeScript. */
const makeUntyped = (...given: unknown[]): unknown =>
  Reflect.apply(make, undefined, given);

const catchFaux = (run: () => unknown) => {
  try {
    run();
  } catch (error) {
    if (error instanceof FauxError) {
      return error;
    }

    throw error;
  }

  throw new Error("Nothing was thrown.");
};

describe("wrong use", () => {
  test("a state that there is not", () => {
    const error = catchFaux(() => makeUntyped(Order, { status: "LOST" }));

    expect(error.code).toBe("REFUSED");
    expect(error.message).toContain("status");
  });

  test("a schema that nobody reads", () => {
    expect(catchFaux(() => makeUntyped({}))).toMatchObject({
      name: "FauxError",
      code: "UNKNOWN_SCHEMA",
    });
  });

  test("a field that is not there, with those that are", () => {
    const error = catchFaux(() => makeUntyped(Order, { custmer: {} }));

    expect(error.code).toBe("UNKNOWN_FIELD");
    expect(error.message).toContain('order has no field "custmer"');
    expect(error.message).toContain("customer, lines, total");
  });

  test("a field that is not there, deep inside", () => {
    const error = catchFaux(() =>
      makeUntyped(Order, { lines: [{}, { prize: 5 }] }),
    );

    expect(error.message).toContain('order has no field "lines.1.prize"');
    expect(error.message).toContain("product, price, count");
  });

  test("things that no state has together", () => {
    const wrong = { status: "OPEN", receipt: { number: "1" } };
    const error = catchFaux(() => makeUntyped(Order, wrong));

    expect(error.code).toBe("NO_BRANCH");
    expect(error.message).toContain('"status":"OPEN","receipt"');
  });

  test("a value that the schema refuses", () => {
    const error = catchFaux(() => make(Order, { lines: [] }));

    expect(error.code).toBe("REFUSED");
    expect(error.message).toContain("This order is not one its schema takes");
    expect(error.message).toContain("lines");
  });

  test("a wrong value of an optional part names that part", () => {
    const Shop = z.object({
      id: z.string(),
      address: z.object({ city: z.string(), zip: z.string() }).nullable(),
    });

    ({ make } = new Faux({ read: zod(), from: { Shop } }).scene());

    const error = catchFaux(() => makeUntyped(Shop, { address: { city: 5 } }));

    expect(error.message).toContain("address.city");
    expect(error.message).not.toContain("zip");

    const other = catchFaux(() =>
      makeUntyped(Shop, { address: { ctiy: "Bonn" } }),
    );

    expect(other.message).toContain('shop has no field "address.ctiy"');
  });

  test("another kind of value is refused wherever it stands, and never passed over", () => {
    const Lamp = z.object({
      id: z.string(),
      kind: z.literal("LAMP"),
      size: z.object({ width: z.number() }),
      tags: z.array(z.string()),
      notes: z.array(z.string()).nullable(),
      owner: Order.options[0].pick({ id: true }),
    });

    ({ make } = new Faux({ read: zod(), from: { Lamp, Order } }).scene());

    const wrong = {
      kind: "CHAIR",
      size: 5,
      tags: "red",
      notes: [5],
      owner: "order-1",
    };

    for (const [name, value] of Object.entries(wrong)) {
      const error = catchFaux(() => makeUntyped(Lamp, { [name]: value }));

      expect(error.code, name).toBe("REFUSED");
      expect(error.message).toContain(`its schema takes: ${name}`);
    }
  });

  test("a union in which no member can meet its own rule", () => {
    const Side = z.object({ length: z.number() }).refine(() => false);
    const Round = z.object({ radius: z.number() }).refine(() => false);
    const Lamp = z.object({ id: z.string(), size: z.union([Side, Round]) });

    ({ make } = new Faux({ read: zod(), from: { Lamp } }).scene());

    expect(catchFaux(() => make(Lamp)).code).toBe("REFUSED");
  });

  test("a field that no state has names those of all states", () => {
    const error = catchFaux(() => makeUntyped(Order, { custmer: {} }));

    expect(error.message).toBe(
      'order has no field "custmer". There is id, customer, lines, total, placed, note, status, receipt, refund.',
    );
  });

  test("nothing to pick from", () => {
    const error = catchFaux(() =>
      make(Order, (_, { pick }) => ({ note: pick([]) })),
    );

    expect(error.code).toBe("NOTHING_TO_PICK");
  });
});

describe("what nobody can know", () => {
  class Money {
    amount = 5;
  }

  const Price = z.instanceof(Money);

  test("is asked for, by the name of the field", () => {
    const Lamp = z.object({ id: z.string(), size: z.object({ of: Price }) });
    const { make } = new Faux({ read: zod(), from: { Lamp } }).scene();
    const error = catchFaux(() => make(Lamp));

    expect(error.code).toBe("NO_VALUE");
    expect(error.message).toBe(
      "Nobody knows a value for lamp.size.of. Say what a good one is with `about`, or in `values`.",
    );
  });

  test("is asked for, as deep as it stands in the last member of a union", () => {
    const Lamp = z.object({
      id: z.string(),
      size: z.union([
        z.object({ width: Price }),
        z.object({ height: z.object({ of: Price }) }),
      ]),
    });

    const { make } = new Faux({ read: zod(), from: { Lamp } }).scene();

    expect(catchFaux(() => make(Lamp)).message).toMatch(
      /for lamp\.size\.(?:width|height\.of)\./,
    );
  });

  test("is asked for, by the name of its schema where that is exported", () => {
    const Lamp = z.object({ id: z.string(), size: z.object({ of: Price }) });
    const from = { Lamp, PriceSchema: Price };

    const read = zod();
    const { make } = new Faux({ read, from }).scene();

    expect(catchFaux(() => make(Lamp)).message).toBe(
      "Nobody knows a value for lamp.size.of. Say what a good one is with `about(PriceSchema, { value })`, or in `values`.",
    );

    const known = about(Price, { value: () => new Money() });

    expect(
      new Faux({ read, from, about: [known] }).scene().make(Lamp).size.of
        .amount,
    ).toBe(5);
  });

  test("is left out where it may be, on every seed", () => {
    const Lamp = z.object({
      id: z.string(),
      one: Price.optional(),
      two: Price.nullable(),
      many: z.array(Price),
      or: z.union([Price, z.string()]),
      never: z.never().optional(),
    });

    const faux = new Faux({ read: zod(), from: { Lamp } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = faux.scene({ seed });

      const lamps = [make(Lamp), make.smallest(Lamp), make.largest(Lamp)];

      for (const [at, lamp] of lamps.entries()) {
        expect(lamp).toEqual({
          id: `lamp-${at + 1}`,
          two: null,
          many: [],
          or: lamp.or,
        });

        expect(lamp.or).toBeTypeOf("string");
      }
    }
  });
});

describe("one that could not be made", () => {
  test("leaves nothing behind", () => {
    expect(() =>
      make(Order, { customer: { name: "Ada" }, lines: [] }),
    ).toThrow();

    expect(made.all()).toEqual([]);
    expect(make(Order).id).toBe("order-1");
  });

  test("leaves nothing behind when a function throws", () => {
    expect(() =>
      make(Order, () => {
        throw new Error("mine");
      }),
    ).toThrow("mine");

    expect(made.all()).toEqual([]);
    expect(make(Order).id).toBe("order-1");
  });

  test("leaves nothing behind when about throws, and says what", () => {
    const Lamp = z.object({ id: z.string(), size: z.number() });
    const Room = z.object({ id: z.string(), lamp: Lamp });

    const { make, made } = new Faux({
      read: zod(),
      from: { Lamp, Room },
      about: [
        about(Room, {
          fields: {
            id: () => {
              throw new Error("mine");
            },
          },
        }),
      ],
    }).scene();

    expect(() => make(Room)).toThrow("mine");
    expect(made.all()).toEqual([]);
  });

  test("leaves nobody behind when somebody who is there has to do", () => {
    const Manager = z.object({ id: z.string(), name: z.string() });
    const city = z.enum(["berlin", "kyiv"]);
    const Office = z.object({ id: z.string(), city, manager: Manager });
    const Desk = z.object({ id: z.string(), office: Office });

    const { make, made } = new Faux({
      read: zod(),
      from: { Manager, Office, Desk },
      about: [about(Office, { fields: { id: (office) => office.city } })],
    }).scene();

    for (let count = 0; count < 5; count += 1) {
      make(Desk, { office: { city: "kyiv" } });
    }

    expect(made(Office)).toHaveLength(1);
    expect(made(Manager)).toHaveLength(1);
  });
});

describe("a call that failed", () => {
  const Address = z.object({ id: z.string(), city: z.string() });
  const Person = z.object({ id: z.string(), address: Address });
  const faux = new Faux({ read: zod(), from: { Person } });
  const plain = faux.scene().make(Person);

  test("changes nothing for those after it, and neither does looking", () => {
    const { make, made } = faux.scene();
    const given: object = { city: 5 };

    expect(() => make(Address, given)).toThrow("city");
    expect(() => make.broken(Address, given)).toThrow("city");
    expect(made(Address)).toEqual([]);
    expect(make(Person)).toEqual(plain);
  });

  test("leaves none of the many that it made", () => {
    const Doc = z.object({ id: z.string(), stars: z.int().max(5) });
    const { make, made } = new Faux({ read: zod(), from: { Doc } }).scene();

    const makeAll = () =>
      make.many(Doc, 3, (_, { index }) => ({ stars: index === 3 ? 9 : 1 }));

    expect(makeAll).toThrow("stars");
    expect(made(Doc)).toEqual([]);
    expect(make(Doc).id).toBe("doc-1");
  });

  test("leaves none of every state", () => {
    const Light = z
      .object({ id: z.string(), color: z.enum(["GREEN", "RED"]) })
      .refine(({ color }) => color === "GREEN");

    const { make, made } = new Faux({ read: zod(), from: { Light } }).scene();

    expect(() => make.every(Light, "color")).toThrow("light");
    expect(made(Light)).toEqual([]);
  });
});
