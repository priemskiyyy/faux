import type { Scene } from "@priemskiyyy/faux";
import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { createShop, sum } from "src/sample/createShop";
import { Customer, Order, Review } from "src/sample/shop";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod/v4";

const faux = createShop();

let { make, made } = faux.scene();

beforeEach(() => {
  ({ make, made } = faux.scene());
});

const toId = (value: unknown) => z.object({ id: z.string() }).parse(value).id;

test("the later one takes the place of the earlier one, also in a database", () => {
  const open = make(Order, { status: "OPEN" });
  const review = make(Review, { order: open });
  const bob = make(Customer, { name: "Bob" });
  const paid = make(Order, open, { status: "PAID", customer: bob });

  expect(paid.id).toBe(open.id);
  expect(paid.customer.name).toBe("Bob");
  expect(review.order.id).toBe(open.id);
  expect(paid).toHaveProperty("receipt");
  expect(made(Order)).toEqual([paid]);

  const ids = made.all().map(({ value }) => toId(value));

  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.indexOf(bob.id)).toBeLessThan(ids.indexOf(paid.id));
  expect(ids.indexOf(paid.id)).toBeLessThan(ids.indexOf(review.id));
});

test("what is not said stays as it was", () => {
  const open = make(Order, { status: "OPEN", note: "Ring twice" });
  const paid = make(Order, open, { status: "PAID" });

  expect(paid).toMatchObject({ ...open, status: "PAID" });
  expect(Object.keys(paid)).toHaveLength(Object.keys(open).length + 1);
  expect(paid).toHaveProperty("receipt.number");
});

test("what was missing stays missing", () => {
  for (let seed = 0; seed < 20; seed += 1) {
    const { make } = faux.scene({ seed });
    const open = make(Order, { status: "OPEN", note: undefined });

    expect(make(Order, open, { status: "PAID" })).not.toHaveProperty("note");
  }
});

test("what the new state does not know goes", () => {
  const paid = make(Order, { status: "PAID" });
  const refunded = make(Order, paid, { status: "REFUNDED" });

  expect(refunded).not.toHaveProperty("receipt");
  expect(refunded).toHaveProperty("refund.reason");
  expect(refunded.lines).toEqual(paid.lines);
});

test("a wrong field by hand still throws", () => {
  const paid = make(Order, { status: "PAID" });
  const wrong = { status: "OPEN", receipt: { number: "1" } };

  // TypeScript refuses it already, so it is called as from JavaScript.
  expect(() => {
    Reflect.apply(make, undefined, [Order, paid, wrong]);
  }).toThrow("No order has all of this");
});

test("what you say of the customer then is true of the same one", () => {
  const open = make(Order, { status: "OPEN" });
  const later = make(Order, open, { customer: { name: "Ada" } });

  expect(later.customer).toEqual({ id: open.customer.id, name: "Ada" });
  expect(made(Customer).map(({ name }) => name)).toEqual(["Ada"]);
});

test("another customer brings their own name", () => {
  const open = make(Order, { customer: { name: "Ada" } });
  const bob = make(Customer, { name: "Bob" });
  const later = make(Order, open, { customer: { id: bob.id } });

  expect(later.customer).toEqual({ id: bob.id, name: "Bob" });

  const stranger = make(Order, open, { customer: { id: "customer-9" } });

  expect(stranger.customer).toEqual({ id: "customer-9", name: "customer 3" });
});

test("a customer who has another name by now keeps it", () => {
  const open = make(Order, { customer: { name: "Ada" } });
  const [ada] = made(Customer);

  make(Customer, ada ?? {}, { name: "Ada Lovelace" });

  const paid = make(Order, open, { status: "PAID" });

  expect(paid.customer.name).toBe("Ada Lovelace");
  expect(made(Customer).map(({ name }) => name)).toEqual(["Ada Lovelace"]);
});

describe("a row that shows somebody who has another name by now shows the new one", () => {
  const PersonId = z.string().brand("PersonId");
  const ProductId = z.string().brand("ProductId");
  const ShopId = z.string().brand("ShopId");
  const Person = z.object({ id: PersonId, name: z.string() });

  const Product = z.object({
    id: ProductId,
    seller: Person,
    fans: z.array(Person).min(1),
  });

  const Shop = z.object({ id: ShopId, product: Product });
  const Sale = z.object({ id: z.string(), shop: Shop, buyer: Person });
  const from = { PersonId, ProductId, ShopId, Person, Product, Shop, Sale };
  const shops = new Faux({ read: zod(), from });
  const bob = { name: "Bob" };

  const check = (run: (scene: Scene) => z.infer<typeof Sale>) => {
    for (let seed = 0; seed < 20; seed += 1) {
      const scene = shops.scene({ seed });
      const { shop, buyer } = run(scene);
      const { product } = shop;
      const people = [buyer, product.seller, ...product.fans];

      expect(scene.made(Shop)).toEqual([shop]);
      expect(scene.made(Product)).toEqual([product]);
      expect(scene.made(Person)).toEqual(expect.arrayContaining(people));
    }
  };

  test("where the later version says so", () => {
    check(({ make }) => make(Sale, make(Sale), { buyer: bob }));
  });

  test("where they changed before", () => {
    check(({ make }) => {
      const { id, product } = make(Shop);

      make(Person, product.seller, bob);

      return make(Sale, { shop: { id } });
    });
  });

  test("where everything belongs to the one that shows them", () => {
    check(({ make, share }) => {
      const { product } = share(Shop);

      for (const fan of product.fans) {
        make(Person, fan, bob);
      }

      return make(Sale);
    });
  });

  test("where another field says so", () => {
    check(({ make }) => {
      const { id, product } = make(Shop);
      const buyer = { ...bob, id: product.seller.id };

      return make(Sale, { shop: { id }, buyer });
    });
  });

  test("and keeps what the one that shows them does not know", () => {
    const Product = z.object({
      id: ProductId,
      name: z.string(),
      note: z.string().optional(),
    });

    // The shelf is nothing of the product, only of the shop that has it.
    const Shop = z.object({
      id: ShopId,
      city: z.string(),
      product: Product.extend({ shelf: z.int() }),
    });

    const Card = Shop.pick({ id: true }).extend({
      product: Product.pick({ id: true, name: true }),
    });

    const Sale = z.object({ id: z.string(), shop: Card });

    const { make, made } = new Faux({
      read: zod(),
      from: { ProductId, ShopId, Product, Shop, Sale },
    }).scene();

    const product = make(Product, { name: "Lamp", note: "sold out" });
    const shop = make(Shop, { product });
    const sale = make(Sale, { shop: { id: shop.id } });

    expect(shop.product.note).toBe("sold out");
    expect(make(Sale, sale)).toEqual(sale);
    expect(made(Shop)[0]).toBe(shop);

    make(Product, product, { name: "Lamp 2" });

    expect(make(Sale, sale).shop.product.name).toBe("Lamp 2");

    expect(made(Shop)).toEqual([
      { ...shop, product: { ...shop.product, name: "Lamp 2" } },
    ]);
  });

  test("where they have less by now", () => {
    const Product = z.object({ id: ProductId, note: z.string().optional() });
    const Shop = z.object({ id: ShopId, product: Product });
    const Sale = z.object({ id: z.string(), shop: Shop });

    const { make, made } = new Faux({
      read: zod(),
      from: { ProductId, ShopId, Product, Shop, Sale },
    }).scene();

    const product = make(Product, { note: "sold out" });
    const sale = make(Sale, { shop: { product } });

    make(Product, product, { note: undefined });

    const { shop } = make(Sale, sale);

    expect(shop.product).toEqual({ id: product.id });
    expect(made(Shop)).toEqual([shop]);
  });
});

test("what is worked out is worked out again", () => {
  const open = make(Order, { lines: [{ price: 5, count: 1 }] });
  const later = make(Order, open, { lines: [{ price: 7, count: 2 }] });

  expect(later.total).toBe(14);
  expect(later.total).toBe(sum(later.lines));
});

test("what you said of a worked out field stays said", () => {
  const open = make(Order, { total: 3 });

  expect(open.total).toBe(3);
  expect(make(Order, open, { status: "PAID" }).total).toBe(3);
});

test("a new name that came from somewhere else is not said of what is worked out", () => {
  const CustomerId = z.string().brand("CustomerId");

  const Person = z.object({
    id: CustomerId,
    name: z.string(),
    greeting: z.string(),
  });

  const Sale = z.object({ id: z.string(), buyerId: CustomerId, buyer: Person });

  const { make, made } = new Faux({
    read: zod(),
    from: { CustomerId, Person, Sale },
    about: [
      about(Person, { fields: { greeting: ({ name }) => `Hi ${name}` } }),
    ],
  }).scene();

  const { id } = make(Person);

  make(Sale, { buyerId: id, buyer: { id, name: "Ada" } });

  const greetings = made(Person).map(
    (one) => make(Person, one, { name: "Bob" }).greeting,
  );

  expect(greetings).toEqual(["Hi Bob"]);
});

test("saying the id of one that is there means that one", () => {
  const ada = make(Customer, { name: "Ada" });

  expect(make(Customer, { id: ada.id })).toEqual(ada);
  expect(made(Customer)).toHaveLength(1);
});

test("a later version is not one more, so the next one has the next number", () => {
  const open = make(Order, { status: "OPEN" });

  make(Order, open, { status: "PAID" });

  expect(make(Order).id).toBe("order-2");
});

test("a rule of the schema wins over what was before", () => {
  const Stay = z
    .object({ id: z.string(), from: z.number(), to: z.number() })
    .refine(({ from, to }) => from <= to);

  for (let seed = 0; seed < 20; seed += 1) {
    const { make } = new Faux({ read: zod(), from: { Stay } }).scene({ seed });
    const stay = make(Stay, { from: 1, to: 2 });
    const { id, from, to } = make(Stay, stay, { from: 5 });

    expect([id, from]).toEqual([stay.id, 5]);
    expect(to).toBeGreaterThanOrEqual(5);
  }
});

test("a part of a list can go into another one", () => {
  const open = make(Order, { lines: [{ product: "Lamp" }, {}] });
  const [lamp] = open.lines;

  expect(make(Order, { lines: [lamp ?? {}] }).lines).toEqual([lamp]);
});

test("the last one wins, also when that is an earlier version", () => {
  const open = make(Order, { status: "OPEN", note: "first" });

  expect(make(Order, { status: "PAID", note: "second" }, open)).toEqual(open);
});

test("what an earlier version does not have stays said", () => {
  const open = make(Order, { status: "OPEN", note: undefined });

  expect(make(Order, { note: "Ring twice" }, open)).toEqual({
    ...open,
    note: "Ring twice",
  });
});

test("one that comes from somewhere else brings those that it needs", () => {
  const open = make(Order, { customer: { name: "Ada" } });
  const other = faux.scene();
  const copy = other.make(Order, structuredClone(open));

  expect(copy).toEqual(open);

  expect(other.made(Customer)).toMatchObject([
    { id: open.customer.id, name: "Ada" },
  ]);
});

test("what only the part knows stays, until it is somebody else", () => {
  const Person = z.object({ id: z.string(), name: z.string() });
  const Seat = Person.extend({ number: z.int().max(99) });
  const Show = z.object({ id: z.string(), title: z.string(), seat: Seat });

  const { make } = new Faux({ read: zod(), from: { Person, Show } }).scene();
  const show = make(Show, { seat: { number: 7 } });

  expect(make(Show, show, { title: "Late" }).seat).toEqual(show.seat);

  const other = make(Show, show, { seat: { id: "person-9" } }).seat;

  expect(other.id).toBe("person-9");
  expect(other).not.toEqual({ ...show.seat, id: "person-9" });
});

describe("What was said by hand since then stays, and who does not fit any more is replaced", () => {
  const PersonId = z.string();

  const Person = z.object({
    id: PersonId,
    phone: z.string().nullable(),
    nick: z.string().optional(),
    rating: z.int().min(1).max(5),
    status: z.enum(["ACTIVE", "LEFT"]),
  });

  const Reachable = Person.pick({ id: true }).extend({ phone: z.string() });
  const Active = z.object({ id: PersonId, status: z.literal("ACTIVE") });

  const Known = z.object({ id: PersonId, nick: z.string() });
  const Good = z.object({ id: PersonId, rating: z.int().min(4).max(5) });
  const LEFT: Partial<z.output<typeof Person>> = { status: "LEFT" };

  test.each([
    ["nothing where the part needs something", Reachable, { phone: null }],
    ["a state that the part does not know", Active, LEFT],
    [
      "nothing at all where the part has to have it",
      Known,
      { nick: undefined },
    ],
    ["less than the part allows", Good, { rating: 2 }],
  ])("%s", (_, Part, said) => {
    const Call = z.object({ id: z.string(), person: Part });

    for (let seed = 0; seed < 20; seed += 1) {
      const scene = new Faux({
        read: zod(),
        from: { Person, PersonId, Call },
        seed,
      }).scene();

      const call = scene.make(Call);
      const [first] = scene.made(Person);
      const changed = scene.make(Person, first ?? {}, said);
      const later = scene.make(Call, call);
      const { person } = later;

      expect({ nick: undefined, ...changed }).toMatchObject(said);
      expect(scene.made(Person)[0]).toEqual(changed);
      expect(later.id).toBe(call.id);
      expect(person.id).not.toBe(changed.id);
      expect(scene.made(Person)[1]).toMatchObject(person);
    }
  });

  describe("also where somebody else shows them", () => {
    const TeamId = z.string();
    const parts = { person: Reachable };

    const Team = z.object({ id: TeamId, ...parts });
    const Pair = z.object({ id: TeamId, personId: PersonId, ...parts });
    const Desk = z.object({ id: TeamId, room: z.object(parts) });
    const Many = z.object({ id: TeamId, people: z.array(Reachable).min(2) });
    const Maybe = z.object({ id: TeamId, person: Reachable.nullable() });

    test.each([
      ["as they are", Team],
      ["next to their id", Pair],
      ["further inside", Desk],
      ["with others", Many],
      ["or nobody", Maybe],
    ])("%s", (_, Row) => {
      const Match = z.object({ id: z.string(), teams: z.array(Row).min(1) });

      for (let seed = 0; seed < 20; seed += 1) {
        const scene = new Faux({
          read: zod(),
          from: { Person, PersonId, Team: Row, TeamId, Match },
          seed,
        }).scene();

        const match = scene.make(Match);

        for (const person of scene.made(Person)) {
          scene.make(Person, person, { phone: null });
        }

        const { id, teams } = scene.make(Match, match);

        expect(id).toBe(match.id);
        expect(scene.made(Row)).toEqual(expect.arrayContaining(teams));
        expect(scene.made(Row)).toHaveLength(match.teams.length);
      }
    });
  });

  test("also where somebody is a part of themselves", () => {
    const Friend = Person.extend({ friend: Reachable });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make: one, made: all } = new Faux({
        read: zod(),
        from: { PersonId, Friend },
        seed,
      }).scene();

      const later = one(Friend, one(Friend), { phone: null });
      const friends = all(Friend);

      expect(later.phone).toBeNull();
      expect(later.friend.id).not.toBe(later.id);

      expect(friends).toContainEqual(expect.objectContaining(later.friend));
    }
  });
});
