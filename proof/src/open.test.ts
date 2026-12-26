import { Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

describe("Zod: an open object takes what you say, under any name", () => {
  const EventId = z.string().brand("EventId");
  const Event = z.looseObject({ id: EventId, type: z.string() });
  const Prices = z.object({ id: z.string() }).catchall(z.number().max(99));

  const Log = z.object({
    id: z.string(),
    event: Event.pick({ id: true }),
    data: z.looseObject({ source: z.string() }),
  });

  const { make, made } = new Faux({
    read: zod(),
    from: { EventId, Event, Prices, Log },
  }).scene();

  test("it is there, and nothing else is", () => {
    const click = make(Event, { x: 10, target: { tag: "a" } });

    expect(click).toMatchObject({ x: 10, target: { tag: "a" } });
    expect(Object.keys(click)).toEqual(["id", "type", "x", "target"]);
    expect(Object.keys(make(Event))).toEqual(["id", "type"]);
    expect(Object.keys(make.largest(Event))).toEqual(["id", "type"]);
  });

  test("a later version keeps it, and may say something else", () => {
    const click = make(Event, { x: 10, y: 20 });
    const later = make(Event, click, { type: "tap", y: 30 });

    expect(later).toEqual({ ...click, type: "tap", y: 30 });
    expect(made(Event)).toContainEqual(later);
  });

  test("also deeper, and in a part of somebody", () => {
    const log = make(Log, { data: { version: 3 }, event: { x: 10 } });

    expect(log.data).toMatchObject({ version: 3 });
    expect(log.event).toMatchObject({ x: 10 });

    const later = make(Log, log, { data: { source: "web" } });

    expect(later.data).toEqual({ source: "web", version: 3 });
    expect(later.event).toEqual(log.event);
  });

  test("a part shows nothing of its row by itself", () => {
    const { event } = make(Log);

    expect(Object.keys(event)).toEqual(["id"]);
  });

  test("a rule over the whole does not lose it", () => {
    const Even = Event.extend({ x: z.int(), y: z.int() }).refine(
      ({ x, y }) => (x + y) % 2 === 0,
    );

    for (let seed = 0; seed < 20; seed += 1) {
      const scene = new Faux({ read: zod(), from: { Even }, seed }).scene();

      expect(scene.make(Even, { target: "a" })).toHaveProperty("target", "a");
    }
  });

  test("what the schema does not take there is refused", () => {
    expect(make(Prices, { lamp: 12 })).toMatchObject({ lamp: 12 });
    expect(() => make(Prices, { lamp: 1200 })).toThrow("lamp");
  });

  test("what only another state knows is left out, also where both are open", () => {
    const id = z.string();

    const Task = z.discriminatedUnion("status", [
      z.looseObject({ id, status: z.literal("OPEN"), due: z.string() }),
      z.looseObject({ id, status: z.literal("DONE"), by: z.string() }),
    ]);

    const scene = new Faux({ read: zod(), from: { Task } }).scene();
    const open = scene.make(Task, { status: "OPEN", color: "red" });
    const done = scene.make(Task, open, { status: "DONE" });

    expect(Object.keys(done)).toEqual(["id", "status", "by", "color"]);
  });

  test("a union gives the member that takes what was said", () => {
    const Amounts = z.object({ id: z.string() }).catchall(z.number());
    const Names = z.object({ id: z.string() }).catchall(z.string());
    const Table = z.union([Amounts, Names]);

    for (let seed = 0; seed < 20; seed += 1) {
      const scene = new Faux({ read: zod(), from: { Table }, seed }).scene();

      expect(scene.make(Table, { lamp: "Ada" })).toHaveProperty("lamp", "Ada");
      expect(scene.make(Table, { lamp: 12 })).toHaveProperty("lamp", 12);
    }
  });

  test("a set may stand there, too, and stays that very set", () => {
    const Groups = z.object({ id: z.string() }).catchall(z.set(z.string()));
    const { make: one } = new Faux({ read: zod(), from: { Groups } }).scene();
    const admins = new Set(["Ada"]);
    const groups = one(Groups, { admins });

    expect(groups["admins"]).toBe(admins);

    expect(one(Groups, groups, { guests: new Set(["Bob"]) })).toEqual({
      ...groups,
      guests: new Set(["Bob"]),
    });
  });

  test("a whole row in another one has all that the row has", () => {
    const Page = z.object({ id: z.string(), event: Event });
    const scene = new Faux({ read: zod(), from: { Event, Page } }).scene();
    const page = scene.make(Page);

    const event = scene.make(Event, page.event, { x: 10 });

    expect(scene.make(Page, page).event).toEqual(event);
    expect(scene.make(Page, { event }).event).toEqual(event);
  });

  test("a customer that takes more fields is a customer all the same", () => {
    const Id = z.uuid();
    const Customer = z.object({ id: Id, name: z.string() });
    const Team = z.object({ id: Id, title: z.string() });
    const Buyer = Customer.and(z.record(z.string(), z.unknown()));
    const Order = z.object({ id: Id, buyer: Buyer });

    const faux = new Faux({
      read: zod(),
      from: { Customer, Buyer, Team, Order },
    });

    const scene = faux.scene();
    const { buyer } = scene.make(Order, { buyer: { note: "calls often" } });
    const { note, ...customer } = buyer;

    expect(faux.unclear).toEqual([["customer", "team", "order"]]);
    expect(note).toBe("calls often");
    expect(scene.made(Customer)).toEqual([customer]);
  });

  test("a closed one still has no other field", () => {
    const Closed = z.strictObject({ id: z.string() });
    const more: Record<string, unknown> = { more: 1 };

    expect(() => make(Closed, more)).toThrow('has no field "more"');
  });
});

test("Effect: an open struct takes what you say, under any name", () => {
  const Event = Schema.StructWithRest(
    Schema.Struct({ id: Schema.String, type: Schema.Literal("CLICK") }),
    [Schema.Record(Schema.String, Schema.Unknown)],
  );

  const { make } = new Faux({ read: effect(), from: { Event } }).scene();
  const click = make(Event, { x: 10 });

  expect(click).toMatchObject({ x: 10 });
  expect(make(Event, click, { y: 20 })).toEqual({ ...click, y: 20 });
  expect(Object.keys(make(Event))).toEqual(["id", "type"]);
});
