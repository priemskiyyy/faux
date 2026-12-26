import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import * as shop from "src/sample/shop";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const { Customer } = shop;

describe("links", () => {
  const Note = z.object({
    id: z.string(),
    customerId: z.string(),
    readBy: z.string().nullable(),
    parentId: z.string().nullable(),
  });

  const faux = new Faux({
    read: zod(),
    from: { ...shop, Note },
    about: [
      about(Note, { links: { customerId: Customer, readBy: Customer } }),
      about(Note, { links: { parentId: Note } }),
    ],
  });

  test("a plain text is somebody's id then, and several about add up", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const note = make(Note);
      const ids = made(Customer).map(({ id }) => id);

      expect(ids).toContain(note.customerId);
      expect(note.parentId).toBeNull();

      if (note.readBy !== null) {
        expect(ids).toContain(note.readBy);
      }
    }
  });

  test("the rows come in the right order", () => {
    const { make, made } = faux.scene();
    const ada = make(Customer);

    make(Note, { customerId: ada.id });

    expect(
      made
        .all()
        .map(({ name }) => name)
        .at(-1),
    ).toBe("note");
  });

  test("they hold for a part inside of something, too", () => {
    const Stamp = z.object({ by: z.string(), text: z.string() });
    const Letter = z.object({ id: z.string(), stamp: Stamp });

    const { make, made } = new Faux({
      read: zod(),
      from: { ...shop, Letter },
      about: [about(Stamp, { links: { by: Customer } })],
    }).scene();

    expect([make(Letter).stamp.by]).toEqual(made(Customer).map(({ id }) => id));
  });
});

describe("fields", () => {
  test("are worked out one after the other, and what you say wins", () => {
    const Name = z.object({
      id: z.string(),
      first: z.string(),
      full: z.string(),
      short: z.string(),
    });

    const { make } = new Faux({
      read: zod(),
      from: { Name },
      about: [
        about(Name, {
          fields: {
            full: ({ first }) => `${first} Lovelace`,
            short: ({ full }) => full.slice(0, 5),
          },
        }),
      ],
    }).scene();

    expect(make(Name, { first: "Ada" })).toMatchObject({
      full: "Ada Lovelace",
      short: "Ada L",
    });

    expect(make(Name, { full: "Grace Hopper" }).short).toBe("Grace");
  });

  test("hold for a part inside of something, too", () => {
    const Line = z.object({ price: z.number(), twice: z.number() });
    const Bill = z.object({ id: z.string(), lines: z.array(Line).min(1) });

    const { make } = new Faux({
      read: zod(),
      from: { Line, Bill },
      about: [about(Line, { fields: { twice: ({ price }) => price * 2 } })],
    }).scene();

    for (const { price, twice } of make(Bill).lines) {
      expect(twice).toBe(price * 2);
    }

    expect(make(Bill, { lines: [{ price: 5 }] }).lines[0]?.twice).toBe(10);
  });

  test("undefined leaves the field out", () => {
    const { make } = new Faux({
      read: zod(),
      from: shop,
      about: [
        about(shop.Order, {
          fields: {
            note: ({ status }) => {
              if (status !== "PAID") {
                return undefined;
              }

              return "Thank you";
            },
          },
        }),
      ],
    }).scene();

    const { OPEN, PAID } = make.every(shop.Order, "status");

    expect(PAID.note).toBe("Thank you");
    expect(OPEN).not.toHaveProperty("note");
  });

  test("an id that is worked out is the one that others hold", () => {
    const Page = z.object({ id: z.string(), slug: z.string() });
    const Link = z.object({ id: z.string(), to: Page.pick({ id: true }) });

    const { make, made } = new Faux({
      read: zod(),
      from: { Page, Link },
      about: [about(Page, { fields: { id: ({ slug }) => `/${slug}` } })],
    }).scene();

    const { to } = make(Link);
    const [page] = made(Page);

    expect(page?.id).toBe(`/${page?.slug}`);
    expect(to.id).toBe(page?.id);
    expect(make(Page, page ?? {}, { slug: "later" }).id).toBe("/later");
  });

  test("a part shows what the row behind it has", () => {
    const { make, made } = new Faux({
      read: zod(),
      from: shop,
      about: [
        about(shop.Customer, {
          fields: { name: (_, { index }) => `Customer no. ${index}` },
        }),
      ],
    }).scene();

    make(shop.Customer);

    const { customer } = make(shop.Order);

    expect(customer.name).toBe("Customer no. 2");
    expect(made(shop.Customer)[1]?.name).toBe("Customer no. 2");
  });

  test("a fixed one is always there, and one that a state does not have is not", () => {
    const { make } = new Faux({
      read: zod(),
      from: shop,
      about: [
        about(shop.Order, {
          fields: { note: "Thank you", receipt: { number: "R-1" } },
        }),
      ],
    }).scene();

    expect(make(shop.Order, { status: "PAID" })).toMatchObject({
      note: "Thank you",
      receipt: { number: "R-1" },
    });

    expect(make(shop.Order, { status: "OPEN" })).not.toHaveProperty("receipt");
  });
});

describe("value", () => {
  test("a small schema is known wherever it is", () => {
    const Price = z.number().int();
    const Lamp = z.object({ id: z.string(), price: Price });
    const Shelf = z.object({ id: z.string(), prices: z.array(Price).min(3) });

    const { make } = new Faux({
      read: zod(),
      from: { Lamp, Shelf },
      about: [about(Price, { value: ({ number }) => number(1, 9) * 100 })],
    }).scene();

    for (const price of [make(Lamp).price, ...make(Shelf).prices]) {
      expect(price % 100).toBe(0);
      expect(price).toBeGreaterThan(0);
    }
  });

  test("something with parts, and what you say wins", () => {
    const Address = z.object({ city: z.string(), zip: z.string() });
    const Shop = z.object({ id: z.string(), address: Address });

    const { make } = new Faux({
      read: zod(),
      from: { Address, Shop },
      about: [about(Address, { value: () => ({ city: "Berlin", zip: "1" }) })],
    }).scene();

    expect(make(Shop).address).toEqual({ city: "Berlin", zip: "1" });
    expect(make(Address)).toEqual({ city: "Berlin", zip: "1" });

    expect(make(Shop, { address: { zip: "2" } }).address).toEqual({
      city: "Berlin",
      zip: "2",
    });
  });

  test("the limits are the limits of the schema, and not of a good one", () => {
    const Address = z.object({ city: z.string().max(20), zip: z.string() });
    const Shop = z.object({ id: z.string(), address: Address });

    const { make } = new Faux({
      read: zod(),
      from: { Shop },
      about: [
        about(Address, { value: () => ({ city: "Bonn", zip: "53111" }) }),
      ],
    }).scene();

    expect(make(Shop).address).toEqual({ city: "Bonn", zip: "53111" });
    expect(make.largest(Shop).address.city).toHaveLength(20);
    expect(make.smallest(Shop).address.city).toBe("");
  });

  test("a whole row, and each one still has an id of its own", () => {
    const City = z.object({ id: z.string(), name: z.string() });

    const { make } = new Faux({
      read: zod(),
      from: { City },
      about: [about(City, { value: () => ({ id: "x", name: "Berlin" }) })],
    }).scene();

    expect(make.many(City, 2)).toEqual([
      { id: "city-1", name: "Berlin" },
      { id: "city-2", name: "Berlin" },
    ]);
  });

  test("an id", () => {
    const UserId = z.string();
    const User = z.object({ id: UserId });

    const { make } = new Faux({
      read: zod(),
      from: { UserId, User },
      about: [about(UserId, { value: ({ index }) => `usr_${index}` })],
    }).scene();

    expect(make.many(User, 2)).toEqual([{ id: "usr_1" }, { id: "usr_2" }]);
  });

  test("what nobody else knows, also in the smallest and the largest", () => {
    class Money {
      amount = 5;
    }

    const Price = z.instanceof(Money);
    const Lamp = z.object({ id: z.string(), price: Price });

    const { make } = new Faux({
      read: zod(),
      from: { Lamp },
      about: [about(Price, { value: () => new Money() })],
    }).scene();

    for (const lamp of [make(Lamp), make.smallest(Lamp), make.largest(Lamp)]) {
      expect(lamp.price.amount).toBe(5);
    }
  });

  test("a wrong one is a mistake, and not passed over", () => {
    const Price = z.number().int().max(5);
    const Lamp = z.object({ id: z.string(), price: Price });

    const { make } = new Faux({
      read: zod(),
      from: { Lamp },
      about: [about(Price, { value: () => 12 })],
    }).scene();

    expect(() => make(Lamp)).toThrow(
      "`about` says 12 for lamp.price, and its schema does not take that",
    );
  });
});

describe("a total that is worked out, and has a limit of its own", () => {
  const Bill = z.object({
    id: z.string(),
    lines: z.array(z.int().min(0).max(1000)).max(5),
    total: z.int().max(2000),
  });

  const sum = (lines: number[]) => lines.reduce((all, one) => all + one, 0);

  test("is asked again with other lines", () => {
    const Folder = z.object({ id: z.string(), bill: Bill });

    const faux = new Faux({
      read: zod(),
      from: { Bill, Folder },
      about: [about(Bill, { fields: { total: ({ lines }) => sum(lines) } })],
    });

    for (let seed = 1; seed <= 20; seed += 1) {
      const { make } = faux.scene({ seed });
      const bills = [make(Bill), make.smallest(Bill), make.largest(Bill)];

      for (const { lines, total } of [...bills, make.largest(Folder).bill]) {
        expect(total).toBe(sum(lines));
      }
    }
  });

  test("is an error with a word about it where no lines are right", () => {
    let count = 0;

    const { make } = new Faux({
      read: zod(),
      from: { Bill },
      about: [
        about(Bill, {
          fields: {
            total: ({ lines }) => {
              count += 1;

              return sum(lines) + 5000;
            },
          },
        }),
      ],
    }).scene();

    expect(() => make(Bill)).toThrow(
      /^`about` says \d+ for bill\.total, and its schema does not take that\.$/,
    );

    expect(count).toBeLessThan(30);
  });

  test("is an error soon where it is always the same", () => {
    let count = 0;

    const { make } = new Faux({
      read: zod(),
      from: { Bill },
      about: [
        about(Bill, {
          fields: {
            total: () => {
              count += 1;

              return 5000;
            },
          },
        }),
      ],
    }).scene();

    expect(() => make(Bill)).toThrow("`about` says 5000 for bill.total");
    expect(count).toBeLessThan(10);
  });
});

test("name", () => {
  const { make } = new Faux({
    read: zod(),
    about: [about(Customer, { name: "person" })],
  }).scene();

  expect(make(Customer).id).toBe("person-1");
});
