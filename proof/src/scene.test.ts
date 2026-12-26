import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { createShop, sum } from "src/sample/createShop";
import * as shop from "src/sample/shop";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod/v4";

const { Customer, CustomerId, Order, Review } = shop;
const faux = createShop();

let { make, made, share } = faux.scene();

beforeEach(() => {
  ({ make, made, share } = faux.scene());
});

describe("a fake", () => {
  test("is whole, valid and readable", () => {
    const order = make(Order);

    expect(Order.safeParse(order).success).toBe(true);
    expect(order.id).toBe("order-1");
    expect(order.customer).toEqual({ id: "customer-1", name: "customer 1" });
    expect(order.total).toBe(sum(order.lines));
    expect(order.placed.at.getUTCFullYear()).toBe(2026);
  });

  test("works without a package", () => {
    const Note = z.object({ id: z.string(), text: z.string() });

    expect(new Faux({ read: zod() }).scene().make(Note)).toEqual({
      id: "one-1",
      text: "text 1",
    });
  });

  test("works for a schema outside of the package, and finds the way into it", () => {
    const Local = z.object({ order: Order, by: z.object({ id: CustomerId }) });
    const local = make(Local);

    expect(made(Order)).toEqual([local.order]);
    expect(made(Customer).map(({ id }) => id)).toContain(local.by.id);
  });
});

describe("what belongs together", () => {
  test("the customer of an order is a real one, found by its id alone", () => {
    const order = make(Order);

    expect(made(Customer)).toEqual([
      { ...order.customer, email: "person1@example.test" },
    ]);
  });

  test("somebody is there wherever an id stands, and one list has different ones", () => {
    for (let seed = 0; seed < 30; seed += 1) {
      const scene = faux.scene({ seed });
      const { author, helpful, pinnedBy } = scene.make(Review);
      const ids = scene.made(Customer).map(({ id }) => id);

      expect(ids).toContain(author.id);
      expect(ids).toEqual(expect.arrayContaining(helpful));
      expect(new Set(helpful).size).toBe(helpful.length);
      expect(new Set(ids).size).toBe(ids.length);

      if (pinnedBy.customerId !== null) {
        expect(ids).toContain(pinnedBy.customerId);
      }
    }
  });

  test("of one that you give, the part that fits is taken", () => {
    const ada = make(Customer, { name: "Ada" });
    const part = { id: ada.id, name: "Ada" };

    expect(make(Order, { customer: ada }).customer).toEqual(part);
    expect(make(Order, { customer: { id: ada.id } }).customer).toEqual(part);
    expect(made(Customer)).toEqual([ada]);
  });

  test("what you say of a customer is true of the real one", () => {
    const { customer } = make(Order, { customer: { name: "Ada" } });

    expect(made(Customer)).toHaveLength(1);
    expect(made(Customer)[0]).toMatchObject({ id: customer.id, name: "Ada" });
  });

  test("a part can say something that the real one does not have", () => {
    const UserId = z.string();
    const User = z.object({ id: UserId, role: z.enum(["GUEST", "STAFF"]) });

    const Member = z.object({
      id: UserId,
      role: z.enum(["ADMIN", "MEMBER"]),
      level: z.number().int().min(1).max(9),
    });

    const Team = z.object({ id: z.string(), members: z.array(Member) });

    const scene = new Faux({
      read: zod(),
      from: { UserId, User, Team },
    }).scene();

    const { members } = scene.make(Team, {
      members: [{ role: "ADMIN", level: 3 }, {}],
    });

    expect(members[0]).toMatchObject({ role: "ADMIN", level: 3 });

    expect(scene.made(User).map(({ id }) => id)).toEqual(
      members.map(({ id }) => id),
    );
  });

  test("all fields of one fake that belong to a customer belong to the same one", () => {
    const Visit = z.object({
      id: z.string(),
      customerId: CustomerId,
      customer: Customer,
    });

    const ada = make(Customer, { name: "Ada" });
    const visit = make(Visit);

    expect(visit.customer.id).toBe(visit.customerId);

    expect(make(Visit, { customerId: ada.id }).customer).toEqual(ada);

    const other = make(Visit, { customer: { name: "Bob" } });

    expect(other.customer.name).toBe("Bob");
    expect(other.customer.id).toBe(other.customerId);
    expect(other.customerId).not.toBe(ada.id);
  });

  test("also where nothing in their names says so", () => {
    const Visit = z.object({
      id: z.string(),
      openedById: CustomerId,
      customer: Customer,
    });

    make(Customer, { name: "Ada" });

    const visit = make(Visit);
    const other = make(Visit, { customer: { name: "Bob" } });

    expect(visit.openedById).toBe(visit.customer.id);
    expect(other.openedById).toBe(other.customer.id);
    expect(other.openedById).not.toBe(visit.openedById);
  });

  test("two that must not be the same are not", () => {
    const AccountId = z.string();
    const Account = z.object({ id: AccountId });

    const Transfer = z
      .object({ id: z.string(), fromId: AccountId, toId: AccountId })
      .refine(({ fromId, toId }) => fromId !== toId);

    const bank = new Faux({
      read: zod(),
      from: { AccountId, Account, Transfer },
    });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = bank.scene({ seed });
      const { fromId, toId } = make(Transfer);

      expect(fromId).not.toBe(toId);

      expect(made(Account).map(({ id }) => id)).toEqual(
        expect.arrayContaining([fromId, toId]),
      );
    }
  });
});

describe("share", () => {
  test("from now on all belong to this one", () => {
    const ada = share(Customer, { name: "Ada" });
    const orders = make.many(Order, 5);

    make(Review);

    expect(new Set(orders.map(({ customer }) => customer.id))).toEqual(
      new Set([ada.id]),
    );

    expect(made(Customer)).toEqual([ada]);
  });

  test("somebody else is somebody else", () => {
    const ada = share(Customer, { name: "Ada" });
    const { customer } = make(Order, { customer: { name: "Bob" } });

    expect(customer.name).toBe("Bob");
    expect(customer.id).not.toBe(ada.id);
  });

  test("is about the newest version of that one", () => {
    const ada = share(Customer, { name: "Ada" });

    make(Customer, ada, { name: "Ada Lovelace" });

    expect(make(Order).customer).toEqual({ id: ada.id, name: "Ada Lovelace" });
  });

  test("an empty part belongs to the shared one, too", () => {
    const ada = share(Customer, { name: "Ada" });

    expect(make(Order, { customer: {} }).customer.id).toBe(ada.id);
  });
});

describe("many", () => {
  test("twenty orders of three customers", () => {
    const customers = make.many(Customer, 3);

    const orders = make.many(Order, 20, (_, { pick }) => ({
      customer: pick(customers),
    }));

    expect(new Set(orders.map(({ customer }) => customer.id)).size).toBe(3);
    expect(made(Customer)).toHaveLength(3);
  });

  test("each one is another one", () => {
    expect(make.many(Order, 3).map(({ id }) => id)).toEqual([
      "order-1",
      "order-2",
      "order-3",
    ]);
  });
});

describe("overrides", () => {
  test("a list says how many there are, and each one is filled up", () => {
    const { lines, total } = make(Order, {
      lines: [
        { price: 5, count: 2 },
        { price: 1, count: 1 },
      ],
    });

    expect(lines).toEqual([
      { product: "product 1001", price: 5, count: 2 },
      { product: "product 2001", price: 1, count: 1 },
    ]);

    expect(total).toBe(11);
  });

  test("they choose the branch", () => {
    expect(make(Order, { status: "PAID" })).toHaveProperty("receipt.number");

    expect(make(Order, { refund: { reason: "LATE" } })).toMatchObject({
      status: "REFUNDED",
      refund: { reason: "LATE" },
    });
  });

  test("one after the other, and a function sees what was made", () => {
    const expensive = { lines: [{ price: 500, count: 1 }] };

    expect(
      make(Order, expensive, { status: "PAID" }, ({ total }) => ({
        note: `${total} euros`,
      })),
    ).toMatchObject({ status: "PAID", note: "500 euros" });
  });

  test("a function is told which one it is", () => {
    const notes = make
      .many(Order, 3, (_, { index }) => ({ note: `n${index}` }))
      .map(({ note }) => note);

    expect(notes).toEqual(["n1", "n2", "n3"]);
  });

  test("what a function looks at leaves nothing behind", () => {
    make(Order, () => ({}));

    expect(made.all()).toHaveLength(2);
    expect(make(Order).id).toBe("order-2");
  });

  test("undefined among them says nothing", () => {
    // TypeScript refuses it already, so it is called as from JavaScript.
    const order: unknown = Reflect.apply(make, undefined, [
      Order,
      { status: "PAID" },
      undefined,
    ]);

    expect(order).toHaveProperty("receipt.number");
  });

  test("undefined leaves something out", () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const order = faux.scene({ seed }).make(Order, { note: undefined });

      expect(order).not.toHaveProperty("note");
    }
  });

  test("a part without an id can be given whole", () => {
    const Payment = z.union([
      z.object({ card: z.string() }),
      z.object({ iban: z.string() }),
    ]);

    const Bill = z.object({ id: z.string(), payment: Payment });
    const bills = new Faux({ read: zod(), from: { Payment, Bill } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = bills.scene({ seed });
      const payment = make(Payment, { iban: "DE1" });

      expect(make(Bill, { payment }).payment).toEqual({ iban: "DE1" });
      expect(made(Payment)).toHaveLength(1);
    }
  });
});

describe("made", () => {
  test("all: what others belong to comes first", () => {
    const { author, order } = make(Review);

    const ids = made.all().map(({ value }) => {
      const { id } = z.object({ id: z.string() }).parse(value);

      return id;
    });

    expect(ids.at(-1)).toBe("review-1");
    expect(ids).toEqual(expect.arrayContaining([author.id, order.id]));
  });

  test("all: only what has an id", () => {
    const Kind = z.enum(["A", "B"]);
    const Thing = z.object({ id: z.string(), kind: Kind });
    const scene = new Faux({ read: zod(), from: { Kind, Thing } }).scene();

    scene.make(Kind);
    scene.make(Thing);

    expect(scene.made.all().map(({ name }) => name)).toEqual(["thing"]);
  });

  test("two schemas without a name do not get in each other's way", () => {
    const { make, made } = new Faux({ read: zod() }).scene();

    make(z.object({ id: z.string(), a: z.string() }));
    make(z.object({ id: z.string(), b: z.string() }));

    expect(made.all()).toHaveLength(2);
  });
});

describe("ids", () => {
  test("numbers count, and none comes twice", () => {
    const Ticket = z.object({ id: z.number().int().positive() });
    const { make, made } = new Faux({ read: zod(), from: { Ticket } }).scene();

    expect(make.many(Ticket, 20).map(({ id }) => id)).toEqual(
      Array.from({ length: 20 }, (_, at) => at + 1),
    );

    expect(made(Ticket)).toHaveLength(20);
  });

  test("stay what they are when a rule refuses the first tries", () => {
    const TeamId = z.string().brand("TeamId");

    const listIds = (id: z.ZodType) => {
      const Team = z
        .object({ id, size: z.int() })
        .refine(({ size }) => size % 3 === 0);

      const { make } = new Faux({ read: zod(), from: { Team } }).scene();

      return make.many(Team, 6).map((team) => team.id);
    };

    const texts = [1, 2, 3, 4, 5, 6].map((index) => `team-${index}`);

    expect(listIds(z.string())).toEqual(texts);
    expect(listIds(TeamId)).toEqual(texts);
    expect(listIds(z.int())).toEqual([1, 2, 3, 4, 5, 6]);
  });

  test("one that you gave is not given to somebody else", () => {
    make(Customer, { id: "customer-2", name: "Ada" });

    const others = make.many(Customer, 3);

    expect(new Set(others.map(({ id }) => id)).size).toBe(3);
    expect(others.map(({ id }) => id)).not.toContain("customer-2");
    expect(made(Customer)).toHaveLength(4);
  });

  test("of a fixed list each comes up once, and then none is left", () => {
    const RoleId = z.enum(["ADMIN", "MEMBER"]);
    const Role = z.object({ id: RoleId, title: z.string() });
    const User = z.object({ id: z.string(), roleId: RoleId });

    const scene = new Faux({
      read: zod(),
      from: { RoleId, Role, User },
    }).scene();

    const roles = scene.make.many(User, 5).map(({ roleId }) => roleId);

    expect(new Set(roles)).toEqual(new Set(["ADMIN", "MEMBER"]));
    expect(scene.made(Role)).toHaveLength(2);
    expect(() => scene.make(Role)).toThrow("Every id that role can have");
    expect(scene.make(Role, { id: "ADMIN", title: "Boss" }).title).toBe("Boss");
  });

  test("are never empty, also in the smallest", () => {
    expect(make.smallest(Customer).id).toBe("customer-1");
  });
});
