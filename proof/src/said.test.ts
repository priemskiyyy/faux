import { runInNewContext } from "node:vm";
import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod/v4";

const read = zod();
const CustomerId = z.string().brand("CustomerId");
const Customer = z.object({ id: CustomerId, name: z.string() });

describe("what is said of one thing in two places", () => {
  const Order = z.object({
    id: z.string(),
    customer: z.object({ id: CustomerId, name: z.string() }),
    payer: z.object({ id: CustomerId, name: z.string() }),
  });

  test("the same id is the same one, with all that was said of it", () => {
    const { make, made } = new Faux({
      read,
      from: { CustomerId, Customer, Order },
    }).scene();

    const id = CustomerId.parse("c1");

    const { customer, payer } = make(Order, {
      customer: { id },
      payer: { id, name: "Ada" },
    });

    expect(customer).toEqual({ id, name: "Ada" });
    expect(payer).toEqual({ id, name: "Ada" });
    expect(made(Customer)).toEqual([{ id, name: "Ada" }]);
  });

  test("what is said in the second place is not worked out in the first", () => {
    const Person = Customer.extend({ greeting: z.string() });
    const Pair = z.object({ id: z.string(), one: Person, other: Person });

    const { make } = new Faux({
      read,
      from: { CustomerId, Person, Pair },
      about: [
        about(Person, { fields: { greeting: ({ name }) => `Hi ${name}` } }),
      ],
    }).scene();

    const id = CustomerId.parse("c1");

    const { one, other } = make(Pair, {
      one: { id, name: "Ada" },
      other: { id, greeting: "Hey" },
    });

    expect(one).toEqual({ id, name: "Ada", greeting: "Hey" });
    expect(other).toEqual(one);
  });

  test("one that is there takes the new name, and stays in its state", () => {
    const Person = Customer.extend({ type: z.literal("PERSON") });
    const Company = Customer.extend({ type: z.literal("COMPANY") });

    const Buyer = z.discriminatedUnion("type", [
      Person.extend({ birthday: z.iso.date() }),
      Company.extend({ vat: z.string() }),
    ]);

    const Sale = z.object({
      id: z.string(),
      buyerId: CustomerId,
      buyer: Buyer,
    });

    const faux = new Faux({ read, from: { CustomerId, Buyer, Sale } });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { id, ...rest } = make(Buyer);
      const { buyer } = make(Sale, { buyerId: id, buyer: { id, name: "Ada" } });

      expect(buyer).toEqual({ ...rest, id, name: "Ada" });
      expect(made(Buyer)).toEqual([buyer]);
    }
  });

  test("a made one that goes into a field of its own is not read again", () => {
    const Letter = z.object({
      id: z.string(),
      stamp: z.object({ id: z.string(), name: z.string(), color: z.string() }),
    });

    const { make, share } = new Faux({
      read,
      from: { CustomerId, Customer, Letter },
    }).scene();

    const ada = share(Customer, { name: "Ada" });

    const { stamp } = make(
      Letter,
      { stamp: { ...ada } },
      { stamp: { color: "red" } },
    );

    expect(stamp).toEqual({ id: ada.id, name: "Ada", color: "red" });
  });
});

describe("what comes from another realm", () => {
  const address = z.object({ city: z.string(), zip: z.string() });
  const Person = Customer.extend({ address });
  const by = Person;
  const Order = z.object({ id: z.string(), customerId: CustomerId, by });
  const faux = new Faux({ read, from: { CustomerId, Person, Order } });

  let { make, made } = faux.scene();

  beforeEach(() => {
    ({ make, made } = faux.scene());
  });

  /** Like `response.json()` in a test with Jest. */
  const readElsewhere = (source: string): unknown =>
    runInNewContext(`(${source})`);

  const makeUntyped = (...given: unknown[]): unknown =>
    Reflect.apply(make, undefined, given);

  test("is filled up like any other part", () => {
    const said = readElsewhere('{ address: { city: "Berlin" } }');

    expect(makeUntyped(Person, said)).toMatchObject({
      address: { city: "Berlin", zip: "zip 1" },
    });
  });

  test("is still the one that was made, when it is a copy of it", () => {
    const person = make(Person);
    const copy = readElsewhere(JSON.stringify(person));

    expect(makeUntyped(Order, { by: copy })).toMatchObject({
      customerId: person.id,
      by: person,
    });
    expect(made(Person)).toEqual([person]);
  });

  test("is refused where it is a date or an instance of a class", () => {
    for (const source of ["new Date(0)", "new (class Berlin {})()"]) {
      const said = { address: readElsewhere(source) };

      expect(() => makeUntyped(Person, said)).toThrow("address");
    }
  });
});

describe("a part that can be less than its row", () => {
  const UserId = z.string().brand("UserId");
  const role = z.enum(["USER", "ADMIN", "OWNER"]);
  const User = z.object({ id: UserId, role });

  const Request = z.object({
    id: z.string(),
    by: z.object({ id: UserId, role }),
    approver: z.object({ id: UserId, role: z.literal("ADMIN") }),
    seenBy: z.object({ id: UserId, role: z.enum(["ADMIN", "OWNER"]) }),
  });

  test("belongs to somebody who is like that", () => {
    const faux = new Faux({ read, from: { UserId, User, Request } });

    for (let seed = 0; seed < 30; seed += 1) {
      const { make, made, share } = faux.scene({ seed });

      if (seed % 2 === 0) {
        share(User, { role: "USER" });
      }

      const { by, approver, seenBy } = make(Request);

      expect(made(User)).toEqual(expect.arrayContaining([by, approver]));
      expect(made(User)).toContainEqual(seenBy);
    }
  });
});

describe("what a function is shown", () => {
  test("is what is there in the end", () => {
    const Note = z.object({
      id: z.string(),
      by: Customer,
      text: z.string(),
      stars: z.number(),
    });

    const faux = new Faux({ read, from: { CustomerId, Customer, Note } });

    for (let seed = 0; seed < 10; seed += 1) {
      const { make, made } = faux.scene({ seed });

      const note = make(Note, { stars: 5 }, ({ by, stars }) => ({
        by: { id: by.id },
        text: `${by.name}: ${stars}`,
      }));

      expect(note.text).toBe(`${note.by.name}: 5`);
      expect(made(Customer)).toEqual([note.by]);
    }
  });

  test("also of somebody whom a part had to look for", () => {
    const CompanyId = z.string().brand("CompanyId");
    const Company = z.object({ id: CompanyId, title: z.string() });

    const Buyer = z.object({
      id: CustomerId,
      contact: z.string(),
      companyId: CompanyId,
    });

    const Order = z.object({
      id: z.string(),
      buyerIds: z.array(CustomerId),
      buyers: z.array(z.object({ id: CustomerId, contact: z.email() })),
    });

    const Report = z.object({ order: Order });
    const from = { CustomerId, CompanyId, Company, Buyer, Order, Report };
    const faux = new Faux({ read, from });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make.many(Order, 5);

      const { order } = make(Report, { order: { buyers: [{}] } }, () => ({}));
      const rows = made(Buyer);
      const parts = rows.map(({ id, contact }) => ({ id, contact }));
      const companies = made(Company).map(({ id }) => id);

      expect(parts).toEqual(expect.arrayContaining(order.buyers));
      expect(companies).toEqual(rows.map(({ companyId }) => companyId));
    }
  });

  test("also the ids, whoever else comes then", () => {
    const Project = z.object({
      id: z.string(),
      title: z.string(),
      watchers: z.array(Customer),
      reviewers: z.array(Customer),
      owner: Customer,
    });

    const faux = new Faux({ read, from: { CustomerId, Customer, Project } });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = faux.scene({ seed });

      const { title, reviewers, owner } = make(
        Project,
        { reviewers: [{ name: "Ada" }] },
        ({ reviewers: [ada], owner: { id, name } }) => ({
          title: `${ada?.id}, ${id}, ${name}`,
          watchers: [{ name: "Bob" }, { name: "Eve" }],
        }),
      );

      expect(title).toBe(`${reviewers[0]?.id}, ${owner.id}, ${owner.name}`);
    }
  });

  test("also of somebody inside of what is there", () => {
    const Member = z.discriminatedUnion("role", [
      Customer.extend({ role: z.literal("ADMIN"), phone: z.string() }),
      Customer.extend({ role: z.literal("GUEST"), until: z.iso.date() }),
    ]);

    const Project = z.object({
      id: z.string().brand("ProjectId"),
      watchers: z.array(z.object({ id: CustomerId })),
      reviewers: z.array(Customer.extend({ until: z.iso.date() })),
      owner: Customer.extend({ phone: z.string() }),
    });

    const Ticket = z.object({
      id: z.string(),
      title: z.string(),
      project: Project,
    });

    const from = { CustomerId, Member, Project, Ticket };
    const faux = new Faux({ read, from });

    for (let seed = 0; seed < 100; seed += 1) {
      const { make, made } = faux.scene({ seed });

      const { title, project } = make(
        Ticket,
        { project: { reviewers: [{ until: "2026-01-02" }] } },
        ({ project: { owner } }) => ({ title: `ask ${owner.name}` }),
      );

      expect(title).toBe(`ask ${project.owner.name}`);

      expect(made(Member)).toContainEqual(
        expect.objectContaining(project.owner),
      );
    }
  });
});

describe("a wrong `about` is a mistake", () => {
  const Line = z
    .object({ from: z.int(), to: z.int() })
    .refine(({ from, to }) => from < to);

  const Tags = z.array(z.string()).max(2);
  const Page = z.object({ id: z.string(), line: Line, tags: Tags.optional() });

  test("in a value that breaks a rule, or in a list that is too long", () => {
    const wrongLine = about(Line, { value: () => ({ from: 5, to: 1 }) });
    const wrongTags = about(Tags, { value: () => ["a", "b", "c"] });

    for (const wrong of [wrongLine, wrongTags]) {
      const { make } = new Faux({
        read,
        from: { Page },
        about: [wrong],
      }).scene();

      expect(() => make.many(Page, 5)).toThrow(/`about` says .* for page\./);
    }
  });

  test("in the fields of a row that somebody may need", () => {
    const Person = Customer.extend({ age: z.int().max(9) });

    const Post = z.object({
      id: z.string(),
      author: Person.nullable(),
      likedBy: z.array(CustomerId),
    });

    const { make } = new Faux({
      read,
      from: { CustomerId, Customer: Person, Post },
      about: [about(Person, { fields: { age: 99 } })],
    }).scene();

    expect(() => make.many(Post, 5)).toThrow(
      "`about` says 99 for customer.age, and its schema does not take that.",
    );
  });

  test("in an id that is always the same", () => {
    const { make, made } = new Faux({
      read,
      from: { CustomerId, Customer },
      about: [about(Customer, { fields: { id: CustomerId.parse("c1") } })],
    }).scene();

    const first = make(Customer);

    expect(() => make(Customer)).toThrow(
      '`about` says "c1" for customer.id, and that one is taken.',
    );

    expect(make(Customer, first, { name: "Ada" }).id).toBe("c1");
    expect(made(Customer)).toHaveLength(1);
  });
});

describe("an id that can only be one", () => {
  test("is there once, in both libraries", () => {
    const Settings = z.object({ id: z.literal("settings"), size: z.number() });
    const zods = new Faux({ read, from: { Settings } }).scene();

    zods.make(Settings, { size: 5 });

    expect(() => zods.make(Settings)).toThrow(/settings/);
    expect(zods.made(Settings)).toEqual([{ id: "settings", size: 5 }]);

    const Config = Schema.Struct({
      id: Schema.Literal("config"),
      size: Schema.Number,
    });

    const effects = new Faux({ read: effect(), from: { Config } }).scene();

    effects.make(Config, { size: 5 });

    expect(() => effects.make(Config)).toThrow(/config/);
    expect(effects.made(Config)).toEqual([{ id: "config", size: 5 }]);
  });
});

describe("make.every", () => {
  test("is about its field, whatever else is said", () => {
    const Order = z.object({
      id: z.string(),
      status: z.enum(["OPEN", "PAID"]),
      total: z.number(),
    });

    const { make } = new Faux({ read, from: { Order } }).scene();
    const open = make(Order, { status: "OPEN", total: 5 });

    expect(make.every(Order, "status", open)).toEqual({
      OPEN: open,
      PAID: { ...open, status: "PAID" },
    });
  });
});

describe("share", () => {
  test("of a part shares the whole one, and of nobody says so", () => {
    const Line = z.object({ price: z.number() });
    const Ref = Customer.pick({ id: true });
    const Order = z.object({ id: z.string(), customerId: CustomerId });

    const { make, share, made } = new Faux({
      read,
      from: { CustomerId, Customer, Order, Line },
    }).scene();

    const { id } = share(Ref);

    make.many(Order, 2);

    expect(make(Order).customerId).toBe(id);
    expect(made(Customer)).toHaveLength(1);
    expect(() => share(Line)).toThrow(
      "line has no id, so nothing can belong to it.",
    );
  });
});

test("one number after another, when an id was said by hand", () => {
  const { make } = new Faux({ read, from: { CustomerId, Customer } }).scene();

  make(Customer, { id: CustomerId.parse("customer-2") });

  expect(make(Customer).id).toBe("customer-3");
  expect(make(Customer).id).toBe("customer-4");
});
