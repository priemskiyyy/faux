import { Faux } from "@priemskiyyy/faux";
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

test("every: one for each value, each with what only it has", () => {
  const every = make.every(Order, "status", { note: "Hi" });

  expect(Object.keys(every)).toEqual(["OPEN", "PAID", "REFUNDED"]);
  expect(every.PAID.receipt.number).toBeTypeOf("string");
  expect(every.REFUNDED.note).toBe("Hi");
  expect(made(Order)).toHaveLength(3);
});

describe("smallest and largest", () => {
  test("go to the limits", () => {
    const small = make.smallest(Order);
    const large = make.largest(Order);

    expect(small.lines).toHaveLength(1);
    expect(small).not.toHaveProperty("note");
    expect(large.lines).toHaveLength(20);
    expect(large.note).toHaveLength(200);
  });

  test("an id that may be missing is there, and only the smallest has none", () => {
    const Draft = z.object({ id: z.string().optional(), text: z.string() });
    const faux = new Faux({ read: zod(), from: { Draft } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Draft).id).toBe("draft-1");
      expect(make.largest(Draft)).toHaveProperty("id");
      expect(make.smallest(Draft)).not.toHaveProperty("id");
    }
  });

  test("whoever is asked for by their id has one, also where it may be missing", () => {
    const CustomerId = z.string().brand("CustomerId");
    const Customer = z.object({ id: CustomerId.optional(), name: z.string() });
    const from = { CustomerId, Customer };
    const { make, made } = new Faux({ read: zod(), from }).scene();
    const id = make.smallest(CustomerId);

    expect(id).toBe("customer-1");
    expect(made(Customer)).toEqual([{ id, name: "" }]);
  });

  test("of a tree are no forest", () => {
    const Node = z.object({
      get up() {
        return Node.optional();
      },
      get down() {
        return Node.optional();
      },
      get all() {
        return z.array(Node);
      },
    });

    const Tree = z.object({ id: z.string(), top: Node });
    const { make } = new Faux({ read: zod(), from: { Tree } }).scene();
    const { top } = make.largest(Tree);

    expect(make.smallest(Tree).top).toEqual({ all: [] });

    expect(top.all).toHaveLength(50);
    expect(top.up?.down).toEqual({ all: [] });
    expect(top.all[0]?.all).toEqual(Array(5).fill({ all: [] }));
  });

  test("give way to a rule", () => {
    const Contact = z
      .object({
        id: z.string(),
        email: z.email().optional(),
        phone: z.string().optional(),
      })
      .refine(
        ({ email, phone }) => (email === undefined) !== (phone === undefined),
      );

    const Set = z.object({
      id: z.string(),
      sizes: z
        .array(z.enum(["S", "M", "L"]))
        .refine((sizes) => new global.Set(sizes).size === sizes.length),
      pair: z.array(z.string()).refine(({ length }) => length === 2),
    });

    const { make } = new Faux({ read: zod(), from: { Contact, Set } }).scene();

    for (const schema of [Contact, Set]) {
      expect(schema.safeParse(make.smallest(schema)).success).toBe(true);
      expect(schema.safeParse(make.largest(schema)).success).toBe(true);
    }
  });
});

describe("broken", () => {
  test("each is wrong in its field only, and none of them is there", () => {
    make(Order);

    const count = made.all().length;
    const broken = make.broken(Order);

    for (const [field, value] of Object.entries(broken)) {
      const { error } = Order.safeParse(value);

      expect(error?.issues.map(({ path }) => path[0])).toContain(field);
      expect(new Set(error?.issues.map(({ path }) => path[0])).size).toBe(1);
    }

    expect(made.all()).toHaveLength(count);
    expect(make(Order).id).toBe("order-2");
  });

  test("knows the fields that are missing, too", () => {
    for (let seed = 0; seed < 10; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(Object.keys(make.broken(Order))).toContain("note");
    }
  });

  test("a state that you say brings its own fields", () => {
    expect(make.broken(Order, { status: "PAID" })).toHaveProperty("receipt");

    expect(make.broken(Order, { status: "OPEN" })).not.toHaveProperty(
      "receipt",
    );
  });

  test("the last of many is the same as the first one", () => {
    const GuestId = z.string();
    const KeyId = z.string();
    const night = z.int().min(1).max(30);

    const Stay = z
      .object({ from: night, to: night })
      .refine(({ from, to }) => from <= to);

    const Guest = z.object({
      id: GuestId,
      stay: Stay,
      keys: z.array(z.object({ id: KeyId })).min(1),
    });

    const Room = z.object({ id: z.string(), guest: Guest });
    const Key = z.object({ id: KeyId, room: Room });
    const hotel = new Faux({ read: zod(), from: { Guest, Room, Key } });

    for (let seed = 0; seed < 10; seed += 1) {
      const { make } = hotel.scene({ seed });

      for (const schema of [Guest, Room]) {
        const first = make.broken(schema);

        for (let count = 2; count <= 20; count += 1) {
          expect(make.broken(schema)).toEqual(first);
        }
      }
    }
  });

  test("what you change in a made one after it still counts", () => {
    const Customer = z.object({ id: z.string(), tags: z.set(z.string()) });
    const Order = z.object({ id: z.string(), customer: Customer });
    const from = { Customer, Order };
    const { make } = new Faux({ read: zod(), from }).scene();
    const customer = make(Customer, { tags: new Set(["new"]) });
    const said = { customer: { id: customer.id } };

    make.broken(Order, said);
    customer.tags.add("vip");

    expect(make(Order, said).customer.tags).toEqual(new Set(["new", "vip"]));
  });
});

describe("a state that has a name of its own", () => {
  const OrderId = z.string().brand("OrderId");
  const notes = z.array(z.string());

  const Open = z.object({ status: z.literal("OPEN"), id: OrderId, notes });

  const Paid = z.object({
    status: z.literal("PAID"),
    id: OrderId,
    notes,
    paidAt: z.iso.datetime(),
  });

  const Order = z.discriminatedUnion("status", [Open, Paid]);
  const from = { Open, Paid, Order };

  test("is as small and as large as the whole one", () => {
    const { make } = new Faux({ read: zod(), from }).scene();

    expect(make.smallest(Open).notes).toEqual([]);
    expect(make.largest(Open).notes.length).toBeGreaterThan(10);
  });

  test("also a part of a customer", () => {
    const CustomerId = z.string().brand("CustomerId");
    const Customer = z.object({ id: CustomerId, name: z.string(), notes });
    const CustomerRef = Customer.pick({ id: true, notes: true });

    const { make } = new Faux({
      read: zod(),
      from: { Customer, CustomerRef },
    }).scene();

    expect(make.smallest(CustomerRef).notes).toEqual([]);
    expect(make.largest(CustomerRef).notes.length).toBeGreaterThan(10);
  });

  test("only the one that is asked for is so small", () => {
    const TeamId = z.string().brand("TeamId");
    const Team = z.object({ id: TeamId, notes });
    const Owned = Open.extend({ teamId: TeamId });
    const Other = Paid.extend({ teamId: TeamId });
    const Both = z.discriminatedUnion("status", [Owned, Other]);

    const { make, made } = new Faux({
      read: zod(),
      from: { Team, Owned, Other, Both },
    }).scene();

    expect(make.smallest(Owned).notes).toEqual([]);
    expect(made(Team)[0]?.notes).not.toEqual([]);
  });

  test("another one that it points to is of the usual size", () => {
    const Step = Open.extend({ nextId: OrderId });
    const Both = z.discriminatedUnion("status", [Step, Paid]);
    const faux = new Faux({ read: zod(), from: { Step, Paid, Both } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const step = make.largest(Step);
      const others = made(Both).filter(({ id }) => id !== step.id);

      expect(step.notes.length).toBeGreaterThan(10);
      expect(others.every(({ notes }) => notes.length <= 10)).toBe(true);
    }
  });

  test("is made wherever one of them is made", () => {
    const { make, made } = new Faux({ read: zod(), from }).scene();
    const paid = make(Order, { status: "PAID" });
    const open = make(Open);

    expect(made(Paid)).toEqual([paid]);
    expect(made(Open)).toEqual([open]);
    expect(made(Order)).toEqual([paid, open]);
  });

  test("is none any more as soon as it is in another one", () => {
    const { make, made } = new Faux({ read: zod(), from }).scene();
    const open = make(Open);
    const paid = make(Order, open, { status: "PAID" });

    expect(made(Open)).toEqual([]);
    expect(made(Paid)).toEqual([paid]);
  });

  test("is told from the others by a rule, where all have the same fields", () => {
    const Draft = z
      .object({ id: OrderId, sentAt: z.date().nullable() })
      .refine(({ sentAt }) => sentAt === null);

    const Sent = z
      .object({ id: OrderId, sentAt: z.date().nullable() })
      .refine(({ sentAt }) => sentAt !== null);

    const Mail = z.union([Draft, Sent]);

    const { make, made } = new Faux({
      read: zod(),
      from: { Draft, Sent, Mail },
    }).scene();

    const draft = make(Draft);
    const sent = make(Sent);

    expect(made(Draft)).toEqual([draft]);
    expect(made(Sent)).toEqual([sent]);
    expect(made(Mail)).toEqual([draft, sent]);
  });
});
