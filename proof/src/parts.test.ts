import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const read = zod();
const CustomerId = z.string().brand("CustomerId");
const Customer = z.object({ id: CustomerId, name: z.string() });
const CustomerRef = Customer.pick({ id: true, name: true });

const Payment = z.object({
  id: z.string(),
  customer: CustomerRef,
  payerId: CustomerId,
});

describe("a part that a package exports is still a part", () => {
  const from = { Customer, CustomerRef, Payment };

  test("of the real one, also of a shared one", () => {
    for (const ids of [{}, { CustomerId }]) {
      const { make, made, share } = new Faux({
        read,
        from: { ...from, ...ids },
      }).scene();

      const ada = share(Customer, { name: "Ada" });
      const { customer, payerId } = make(Payment);

      expect(customer).toEqual(ada);
      expect(payerId).toBe(ada.id);
      expect(made(Customer)).toEqual([ada]);
    }
  });

  test("alone it is the part of a new one, and no row", () => {
    const { make, made } = new Faux({ read, from }).scene();
    const ref = make(CustomerRef, { name: "Ada" });

    expect(ref).toEqual({ id: "customer-1", name: "Ada" });
    expect(made(Customer)).toEqual([ref]);
    expect(made(CustomerRef)).toEqual([ref]);
    expect(made.all()).toHaveLength(1);
  });

  test("looking at it changes nothing", () => {
    const faux = new Faux({ read, from: { Customer, Payment } });
    const [scene, other] = [faux.scene(), faux.scene()];

    other.made(CustomerRef);

    expect(other.make(Payment)).toEqual(scene.make(Payment));
    expect(other.made(Customer)).toEqual(scene.made(Customer));
  });

  test("what about says of it does not make it a kind", () => {
    const { make, made } = new Faux({
      read,
      from: { Customer, Payment },
      about: [about(CustomerRef, { fields: { name: "Somebody" } })],
    }).scene();

    const { customer } = make(Payment);

    expect(made(Customer).map(({ id }) => id)).toEqual([customer.id]);
  });

  test("a union of parts of several kinds is one of them", () => {
    const TeamId = z.string().brand("TeamId");
    const Team = z.object({ id: TeamId, title: z.string() });

    const Subject = z.discriminatedUnion("type", [
      z.object({ type: z.literal("CUSTOMER"), id: CustomerId }),
      z.object({ type: z.literal("TEAM"), id: TeamId }),
    ]);

    const Event = z.object({ id: z.string(), subject: Subject });
    const faux = new Faux({ read, from: { Customer, Team, Subject, Event } });

    expect(faux.explain(Event)).toEqual([
      {
        field: "subject",
        to: "customer",
        because: "its id is the id of customer",
      },
      { field: "subject", to: "team", because: "its id is the id of team" },
    ]);

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { subject } = make(Event);
      const rows = subject.type === "TEAM" ? made(Team) : made(Customer);

      expect(rows.map(({ id }) => id)).toEqual([subject.id]);
    }
  });

  test("one state of a kind is that kind", () => {
    const OrderId = z.string().brand("OrderId");
    const Base = z.object({ id: OrderId, total: z.number() });
    const OpenOrder = Base.extend({ status: z.literal("OPEN") });
    const PaidOrder = Base.extend({ status: z.literal("PAID") });
    const Order = z.discriminatedUnion("status", [OpenOrder, PaidOrder]);
    const Refund = z.object({ id: z.string(), orderId: OrderId });

    const { make, made } = new Faux({
      read,
      from: { OpenOrder, PaidOrder, Order, Refund },
    }).scene();

    const paid = make(PaidOrder, { total: 5 });

    expect(paid).toEqual({ id: "order-1", total: 5, status: "PAID" });
    expect(made(Order)).toEqual([paid]);
    expect(make(Refund).orderId).toBe("order-2");
  });
});

describe("an id schema that nobody exports", () => {
  test("one kind of several members has an id for each of them", () => {
    const CatId = z.string().brand("CatId");
    const DogId = z.string().brand("DogId");

    const Pet = z.discriminatedUnion("is", [
      z.object({ is: z.literal("CAT"), id: CatId }),
      z.object({ is: z.literal("DOG"), id: DogId }),
    ]);

    const Walk = z.object({ id: z.string(), dogId: DogId });
    const Visit = z.object({ id: z.string(), pet: z.object({ id: DogId }) });
    const faux = new Faux({ read, from: { Pet, Walk, Visit } });

    expect(faux.explain(Walk)).toEqual([
      { field: "dogId", to: "pet", because: "it is the id of pet" },
    ]);

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { dogId } = make(Walk);

      expect(made(Pet)).toEqual([{ is: "DOG", id: dogId }]);

      const { pet } = make(Visit);

      expect(made(Pet)).toContainEqual({ is: "DOG", id: pet.id });
    }
  });

  test("the only one with a uuid is not all that has a uuid", () => {
    const Id = z.uuid();
    const Step = z.object({ id: Id, text: z.string() });
    const Plan = z.object({ id: Id, steps: z.array(Step).min(2) });

    const { make, made } = new Faux({ read, from: { Plan } }).scene();
    const plan = make(Plan);
    const ids = [plan.id, ...plan.steps.map(({ id }) => id)];

    expect(made(Plan)).toEqual([plan]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test("a field that is not called like an id is named by explain", () => {
    const DoctorId = z.uuid();

    const Doctor = z.object({
      id: DoctorId,
      supervisorId: DoctorId.nullable(),
    });

    const Visit = z.object({ id: z.string(), seenBy: DoctorId.nullable() });
    const faux = new Faux({ read, from: { Doctor, Visit } });

    const because =
      "doctor has the same id schema, and so have other things. Say whose id it is with about";

    expect(faux.explain(Visit)).toEqual([
      { field: "seenBy", to: null, because },
    ]);

    expect(faux.explain(Doctor)).toEqual([
      { field: "supervisorId", to: null, because },
    ]);

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Visit).seenBy).toBeNull();
      expect(make(Doctor).supervisorId).toBeNull();
    }
  });
});

test("a part of a union says of its row only what one state has together", () => {
  const ChannelId = z.string();

  const states = [
    { type: "LINK", app: "NONE", icon: "ARROW" },
    { type: "CHAT", app: "MAIL", icon: "LETTER" },
    { type: "CHAT", app: "PHONE", icon: "BELL" },
    { type: "FORM", app: "NONE", icon: "PEN" },
  ];

  const [first, ...others] = states.map(({ type, app, icon }) => ({
    id: ChannelId,
    type: z.literal(type),
    app: z.literal(app),
    icon: z.literal(icon),
  }));

  const own = { url: z.string().optional() };

  const Channel = z.union([
    z.object({ ...first, name: z.string() }),
    ...others.map((one) => z.object({ ...one, name: z.string(), ...own })),
  ]);

  const Part = z.union([
    z.object({ ...first }),
    ...others.map((one) => z.object(one)),
  ]);

  const Loose = z.object({
    id: ChannelId,
    type: z.enum(["LINK", "CHAT", "FORM"]),
    app: z.enum(["NONE", "MAIL", "PHONE"]),
  });

  const Widget = z.object({ id: z.string(), part: Part, loose: Loose });
  const Button = z.object({ id: z.string(), channel: Loose });
  const from = { ChannelId, Channel, Widget, Button };
  const faux = new Faux({ read: zod(), from });

  for (let seed = 0; seed < 60; seed += 1) {
    const { make, made } = faux.scene({ seed });
    const { part, loose } = make(Widget);
    const { channel } = make(Button, { channel: { app: "PHONE" } });

    expect(channel.type).toBe("CHAT");

    for (const { id, type, app } of [part, loose, channel]) {
      expect(made(Channel)).toContainEqual(
        expect.objectContaining({ id, type, app }),
      );

      expect(states).toContainEqual(expect.objectContaining({ type, app }));
    }
  }
});

describe("a part that is a union of states", () => {
  const CustomerId = z.string();
  const ProductId = z.string();
  const name = z.string();

  const on = { id: ProductId, name, status: z.literal("ON") };
  const off = { id: ProductId, name, status: z.literal("OFF") };

  // Written again, as one does for a part, and not with the same text.
  const ProductRef = z.discriminatedUnion("status", [
    z.object(on),
    z.object({ ...off, reason: z.string() }),
  ]);

  // Whoever buys it is made before it says in which state it is.
  const Product = z.discriminatedUnion("status", [
    z.object({ by: CustomerId, ...on }),
    z.object({ by: CustomerId, ...off, reason: z.string() }),
  ]);

  const Customer = z.object({ id: CustomerId, product: ProductRef });
  const kinds = { CustomerId, ProductId, Product, Customer };

  test("says in which state the real one is, also in a circle", () => {
    const faux = new Faux({ read: zod(), from: kinds });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make(Product);
      make(Customer);

      for (const { product } of made(Customer)) {
        expect(made(Product)).toContainEqual(expect.objectContaining(product));
      }
    }
  });

  test("belongs to the one that brought it, if that can be", () => {
    const { make, made } = new Faux({ read: zod(), from: kinds }).scene();

    for (let count = 1; count < 20; count += 1) {
      make(Product);

      expect(made(Product)).toHaveLength(count);
    }
  });

  test("belongs to somebody else, if the one that brought it is in another state", () => {
    const Broken = z.object({ ...off, reason: z.string() });
    const Buyer = z.object({ id: CustomerId, broken: Broken });

    const faux = new Faux({
      read: zod(),
      from: { CustomerId, ProductId, Product, Buyer },
    });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make(Product);

      for (const { broken } of made(Buyer)) {
        expect(made(Product)).toContainEqual(expect.objectContaining(broken));
      }
    }
  });

  test("is no kind of its own when it is exported", () => {
    const faux = new Faux({ read: zod(), from: { ProductRef, ...kinds } });

    expect(faux.unclear).toEqual([]);

    expect(faux.explain(Customer)).toEqual([
      {
        field: "product",
        to: "product",
        because: "its id is the id of product",
      },
    ]);
  });
});

describe("a part that is stricter than its row", () => {
  const Person = z.object({
    id: CustomerId,
    name: z.string().nullable(),
    email: z.email().optional(),
    level: z.int().min(1).max(3),
  });

  const Ticket = z.object({
    id: z.string(),
    personId: CustomerId,
    person: z.object({
      id: CustomerId,
      name: z.string(),
      email: z.email(),
      level: z.int().min(2).max(3),
    }),
    note: z.string(),
  });

  const faux = new Faux({
    read,
    from: { CustomerId, Person, Ticket },
  });

  test("has a row that is like that", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { person, personId } = make(Ticket);

      expect(made(Person)).toEqual([person]);
      expect(personId).toBe(person.id);
    }
  });

  test("is also the one of an id that is named after nobody", () => {
    const { id, person, note } = Ticket.shape;
    const Early = z.object({ id, holderId: CustomerId, person, note });
    const passes = new Faux({ read, from: { CustomerId, Person, Early } });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = passes.scene({ seed });
      const early = make(Early);

      expect(made(Person)).toEqual([early.person]);
      expect(early.holderId).toBe(early.person.id);
    }
  });

  test("stays the same in a later version", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = faux.scene({ seed });

      make(Ticket);

      const one = make(Ticket);

      expect(make(Ticket, one, { note: "x" })).toEqual({ ...one, note: "x" });
    }
  });

  test("has one also as the last of many", () => {
    const Room = z.object({
      id: z.string(),
      people: z
        .array(z.object({ id: CustomerId, name: z.string(), email: z.email() }))
        .length(150),
    });

    const { make, made } = new Faux({
      read,
      from: { CustomerId, Person, Room },
    }).scene();

    const { people } = make(Room);
    const rows = made(Person);

    expect(rows).toHaveLength(150);

    expect(rows.map(({ id, name, email }) => ({ id, name, email }))).toEqual(
      people,
    );
  });

  test("does not change somebody who was there before", () => {
    const { make, made, share } = faux.scene();
    const nobody = share(Person, { name: null });
    const { person } = make(Ticket);

    expect(person.id).not.toBe(nobody.id);
    expect(made(Person)).toEqual([nobody, person]);
  });
});

describe("a part that knows fewer states than its row", () => {
  const RoleId = z.string().brand("RoleId");
  const Role = z.object({ id: RoleId, name: z.string() });

  const BuiltIn = z.object({
    kind: z.literal("BUILT_IN"),
    role: z.enum(["OWNER", "MEMBER"]),
  });

  const Member = z.object({
    id: z.string().brand("MemberId"),
    role: z.discriminatedUnion("kind", [
      BuiltIn,
      z.object({ kind: z.literal("CUSTOM"), ...Role.shape }),
      z.object({ kind: z.literal("GUEST") }),
    ]),
  });

  // Nobody can be made a guest, and a role of one's own is given by its id.
  const ChangeRole = z.object({
    id: Member.shape.id,
    role: z.discriminatedUnion("kind", [
      BuiltIn,
      z.object({ kind: z.literal("CUSTOM"), id: RoleId }),
    ]),
  });

  test("has a row in one that both know", () => {
    const faux = new Faux({ read, from: { Role, Member } });

    for (let seed = 1; seed <= 60; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const change = make(ChangeRole);
      const [member] = made(Member);

      expect(ChangeRole.safeParse(change).success).toBe(true);
      expect(member).toMatchObject(change);
    }
  });
});

test("a whole row in another one is that row, also where one of two has all that the other one has", () => {
  const kind = z.enum(["A", "B", "C"]);
  const Plain = z.object({ kind });
  const Coded = z.object({ kind, code: z.string(), note: z.string() });

  const Node = z.object({
    id: z.string(),
    value: z.union([Plain, Coded]),
    values: z.array(z.union([Coded, Plain])),
  });

  const Page = z.object({ id: z.string(), node: Node });
  const faux = new Faux({ read, from: { Node, Page } });

  for (let seed = 0; seed < 40; seed += 1) {
    const { make, made } = faux.scene({ seed });

    const page = make(Page);
    const largest = make.largest(Page);

    expect(made(Node)).toEqual([page.node, largest.node]);
    expect(make(Page, page)).toEqual(page);
  }
});

describe("a part of a union that is one object", () => {
  const PayId = z.string();

  const Pay = z.discriminatedUnion("type", [
    z.object({ id: PayId, type: z.literal("CARD"), last4: z.string() }),
    z.object({
      id: PayId,
      type: z.literal("CASH"),
      change: z.enum(["YES", "NO"]),
    }),
  ]);

  test("needs no field that only one state has", () => {
    const Shop = z.object({
      id: z.string(),
      pay: z.object({
        id: PayId,
        type: z.enum(["CARD", "CASH"]),
        change: z.enum(["YES", "NO"]).optional(),
      }),
    });

    const faux = new Faux({ read, from: { PayId, Pay, Shop } });

    const types = Array.from({ length: 40 }, (_, seed) => {
      const { make, made } = faux.scene({ seed });
      const { pay } = make(Shop);

      expect(made(Pay)).toEqual([expect.objectContaining(pay)]);
      expect(make(Shop, { pay: { type: "CARD" } }).pay.type).toBe("CARD");

      return pay.type;
    });

    expect(new Set(types)).toEqual(new Set(["CARD", "CASH"]));
  });

  test("is in the state that has what was said", () => {
    const Bill = z.object({ id: z.string(), pay: Pay });
    const faux = new Faux({ read, from: { PayId, Pay, Bill } });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Bill, { pay: { last4: "1234" } }).pay).toMatchObject({
        type: "CARD",
        last4: "1234",
      });
    }
  });

  test("is in that state also as the last of many", () => {
    const Day = z.object({
      id: z.string(),
      pays: z.array(z.object({ id: PayId, last4: z.string() })).length(300),
    });

    const { make, made } = new Faux({
      read,
      from: { PayId, Pay, Day },
    }).scene();

    make(Day);

    expect(made(Pay).map(({ type }) => type)).toEqual(Array(300).fill("CARD"));
  });

  test("is not always in the same state", () => {
    const Bill = z.object({ id: z.string(), pay: Pay });
    const faux = new Faux({ read, from: { PayId, Pay, Bill } });
    const bills = faux.scene().make.many(Bill, 20);

    expect(new Set(bills.map(({ pay }) => pay.type)).size).toBe(2);
  });
});
