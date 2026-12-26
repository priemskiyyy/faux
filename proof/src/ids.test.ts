import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const read = zod();
const SEEDS = Array.from({ length: 30 }, (_, seed) => seed);

const CustomerId = z.string();
const Customer = z.object({ id: CustomerId, name: z.string() });

describe("an exported part", () => {
  test("may have nothing but the id", () => {
    const CustomerRef = Customer.pick({ id: true });
    const Order = z.object({ id: z.string(), customer: CustomerRef });
    const faux = new Faux({ read, from: { Customer, CustomerRef, Order } });
    const { make, made, share } = faux.scene();
    const ada = share(Customer, { name: "Ada" });

    expect(make(Order).customer).toEqual({ id: ada.id });
    expect(made.all().map(({ name }) => name)).toEqual(["customer", "order"]);
  });

  test("is one of its own where its kind has it under its own name", () => {
    const Id = z.uuid();
    const Name = z.string().min(1);
    const ProjectTag = z.object({ id: Id, name: Name });
    const ProjectRef = z.object({ id: Id, name: Name });

    const Project = z.object({
      id: Id,
      name: Name,
      tags: z.array(ProjectTag).min(1),
      parent: ProjectRef,
    });

    const faux = new Faux({
      read,
      from: { ProjectTag, ProjectRef, Project },
    });

    for (const seed of SEEDS) {
      const { make, made } = faux.scene({ seed });
      const { tags } = make(Project);

      expect(made(ProjectTag)).toEqual(tags);
      expect(made(Project).map(({ id }) => id)).not.toContain(tags[0]?.id);
      expect(made(ProjectTag)).not.toEqual(made(ProjectRef));
    }

    expect(faux.scene().make(ProjectTag, { name: "new" }).name).toBe("new");
  });

  test("stands for its kind in about, too", () => {
    const CustomerRef = Customer.pick({ id: true, name: true });
    const Note = z.object({ id: z.string(), by: z.string() });

    const { make, made } = new Faux({
      read,
      from: { CustomerId, Customer, CustomerRef, Note },
      about: [about(Note, { links: { by: CustomerRef } })],
    }).scene();

    const { by } = make(Note);

    expect(made(Customer).map(({ id }) => id)).toEqual([by]);
  });
});

describe("where all have the same id schema, a field names its owner", () => {
  const owners = {
    Customer: "customers",
    Company: "companies",
    Category: "categories",
    Address: "addresses",
    Inbox: "inboxes",
    Branch: "branches",
    Day: "days",
    Person: "people",
    Child: "children",
    SalesPerson: "salesPeople",
    Salesman: "salesmen",
    Analysis: "analyses",
    Index: "indices",
    Matrix: "matrices",
    Leaf: "leaves",
    Knife: "knives",
    Medium: "media",
    Criterion: "criteria",
    Quiz: "quizzes",
  };

  for (const [name, plural] of Object.entries(owners)) {
    test(`as ${plural}`, () => {
      const Id = z.uuid();
      const Owner = z.object({ id: Id, name: z.string() });
      const Other = z.object({ id: Id, title: z.string() });
      const Part = z.object({ id: Id });

      const Report = z.object({
        id: z.string(),
        [plural]: z.array(Part).min(1),
        [`${plural}Ids`]: z.array(Id).min(1),
        [`main_${plural}`]: z.array(Part).min(1),
      });

      const faux = new Faux({ read, from: { [name]: Owner, Other, Report } });
      const { make, made } = faux.scene();

      make(Report);

      const owner = made.all()[0]?.name;

      expect(made(Owner).length).toBeGreaterThan(0);
      expect(made(Other)).toEqual([]);
      expect(owner?.toLowerCase()).toBe(name.toLowerCase());

      expect(faux.explain(Report).map(({ to }) => to)).toEqual([
        owner,
        owner,
        owner,
      ]);
    });
  }

  test("and not somebody whose name only begins like it", () => {
    const Id = z.uuid();
    const Bus = z.object({ id: Id, line: z.int() });
    const Business = z.object({ id: Id, name: z.string() });
    const City = z.object({ id: z.string(), businessId: Id, busId: Id });
    const faux = new Faux({ read, from: { Bus, Business, City } });

    expect(faux.explain(City).map(({ field, to }) => [field, to])).toEqual([
      ["businessId", "business"],
      ["busId", "bus"],
    ]);
  });
});

test("a field belongs to the one that is written the same, before one that only has it as a plural", () => {
  const Id = z.uuid();
  const Media = z.object({ id: Id, url: z.string() });
  const Medium = z.object({ id: Id, material: z.string() });

  const Post = z.object({
    id: z.string(),
    mediaId: Id,
    mediumId: Id,
    mediumIds: z.array(Id),
  });

  const both = [
    { Media, Medium, Post },
    { Medium, Media, Post },
  ];

  for (const from of both) {
    const faux = new Faux({ read, from });

    expect(faux.explain(Post).map(({ to }) => to)).toEqual([
      "media",
      "medium",
      "medium",
    ]);
  }
});

describe("ids from a fixed list", () => {
  const ColorId = z.union([z.literal("RED"), z.literal("BLUE")]);
  const Color = z.object({ id: ColorId, hex: z.string() });

  const Car = z.object({
    id: z.string(),
    colorId: ColorId,
    inside: Color,
  });

  const faux = new Faux({ read, from: { ColorId, Color, Car } });

  test("may be written as a union, or as a union of unions", () => {
    const Deep = z.union([z.enum(["GREEN", "GRAY"]), ColorId]);
    const Shade = z.object({ id: Deep, hex: z.string() });
    const Wall = z.object({ id: z.string(), shadeId: Deep });

    const { make, made } = new Faux({
      read,
      from: { ShadeId: Deep, Shade, Wall },
    }).scene();

    const { shadeId } = make(Wall);

    expect(made(Shade).map(({ id }) => id)).toEqual([shadeId]);
    expect(make.many(Shade, 3)).toHaveLength(3);
    expect(() => make(Shade)).toThrow("Every id that shade can have is taken");
  });

  test("somebody new has one that is free", () => {
    for (const seed of SEEDS) {
      const { make, made } = faux.scene({ seed });
      const first = make(Car, { inside: { hex: "#f00" } });
      const second = make(Car, { inside: { hex: "#00f" } });

      expect(first.inside.id).not.toBe(second.inside.id);
      expect(made(Color)).toEqual([first.inside, second.inside]);
    }
  });
});

test("a union of kinds is itself, also where all of them share one uuid schema", () => {
  const Id = z.uuid();
  const Buyer = z.object({ id: Id, name: z.string() });

  const Payer = z.discriminatedUnion("type", [
    z.object({ id: Id, type: z.literal("PERSON"), name: z.string() }),
    z.object({ id: Id, type: z.literal("COMPANY"), vat: z.string() }),
  ]);

  const Invoice = z.object({ id: Id, buyer: Payer });
  const faux = new Faux({ read, from: { Buyer, Payer, Invoice } });

  for (const seed of SEEDS) {
    const { make, made } = faux.scene({ seed });
    const { buyer } = make(Invoice);

    expect(made(Payer)).toEqual([buyer]);
    expect(made(Buyer)).toEqual([]);
  }
});

describe("an id that Faux cannot write", () => {
  test("says so, and not that it is taken", () => {
    const User = z.object({
      id: z.string().refine((id) => id.startsWith("usr_")),
      name: z.string(),
    });

    const { make } = new Faux({ read, from: { User } }).scene();

    expect(() => make(User)).toThrow(
      expect.objectContaining({ code: "NO_VALUE" }),
    );

    const { make: right } = new Faux({
      read,
      from: { User },
      about: [about(User.shape.id, { value: ({ index }) => `usr_${index}` })],
    }).scene();

    expect(right.many(User, 2).map(({ id }) => id)).toEqual(["usr_1", "usr_2"]);
  });

  test("has parts, and is made like any other value", () => {
    const Point = z.object({
      id: z.object({ x: z.int(), y: z.int() }),
      name: z.string(),
    });

    const { make } = new Faux({ read, from: { Point } }).scene();

    expect(Point.safeParse(make(Point)).success).toBe(true);
  });
});
