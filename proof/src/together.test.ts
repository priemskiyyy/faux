import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test, vi } from "vitest";
import { z } from "zod/v4";

const read = zod();

const createSpan = (moment: z.ZodType<string>) =>
  z
    .object({
      id: z.string(),
      title: z.string(),
      place: z.string(),
      startsAt: moment,
      endsAt: moment,
    })
    .refine(({ startsAt, endsAt }) => startsAt < endsAt, {
      error: "It has to end after it starts",
    });

describe("a rule over two fields, when one of them is said", () => {
  test("the other one follows, for numbers and dates", () => {
    const Event = z
      .object({ id: z.string(), startsAt: z.date(), endsAt: z.date() })
      .refine(({ startsAt, endsAt }) => startsAt < endsAt);

    const Range = z
      .object({ id: z.string(), from: z.int(), to: z.int() })
      .refine(({ from, to }) => from < to);

    const faux = new Faux({ read });

    for (let seed = 0; seed < 50; seed += 1) {
      const { make } = faux.scene({ seed });
      const day = new Date(Date.UTC(1990 + seed, seed % 12, 1 + (seed % 28)));
      const number = seed * 997 - 20_000;

      expect(make(Event, { startsAt: day }).startsAt).toEqual(day);
      expect(make(Event, { endsAt: day }).endsAt).toEqual(day);
      expect(make(Range, { from: number }).from).toBe(number);
      expect(make(Range, { to: number }).to).toBe(number);

      const event = make(Event);
      const later = new Date(event.endsAt.getTime() + 1000);

      expect(make(Event, event, { startsAt: later }).startsAt).toEqual(later);
    }
  });

  test("the other one follows, for dates that are written as a text", () => {
    const faux = new Faux({ read });

    const some = [
      { Span: createSpan(z.iso.date()), said: "2031-12-31" },
      { Span: createSpan(z.iso.datetime()), said: "1999-12-31T23:59:59Z" },
      { Span: createSpan(z.iso.datetime()), said: "2031-05-01T10:00:00.000Z" },
      { Span: createSpan(z.iso.time()), said: "12:30:00" },
    ];

    for (const { Span, said } of some) {
      for (let seed = 0; seed < 20; seed += 1) {
        const { make } = faux.scene({ seed });

        expect(make(Span, { startsAt: said }).startsAt).toBe(said);
        expect(make(Span, { endsAt: said }).endsAt).toBe(said);
      }
    }
  });

  test("everything else stays as it is without the rule", () => {
    const Signup = z.object({
      id: z.string(),
      nick: z.string(),
      city: z.string(),
      password: z.string(),
      confirm: z.string(),
    });

    const Strict = Signup.refine(
      ({ password, confirm }) => password === confirm,
    );

    const faux = new Faux({ read });

    for (let seed = 0; seed < 20; seed += 1) {
      const { nick, city } = faux.scene({ seed }).make(Signup);

      expect(
        faux.scene({ seed }).make(Strict, { password: "secret" }),
      ).toMatchObject({ nick, city, password: "secret", confirm: "secret" });
    }
  });

  test("also in the smallest and the largest", () => {
    const Room = z.object({
      id: z.string(),
      name: z.string().min(2).max(40),
      seats: z.int().min(1).max(90),
      tags: z.array(z.string()).max(10),
      note: z.string().max(9).optional(),
      from: z.int().min(0).max(23),
      to: z.int().min(0).max(23),
    });

    const Strict = Room.refine(({ from, to }) => from < to);
    const faux = new Faux({ read });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = faux.scene({ seed });
      const small = make.smallest(Strict);
      const large = make.largest(Strict);

      expect(small).toMatchObject({ seats: 1, from: 0, tags: [] });
      expect(small.name).toHaveLength(2);
      expect(small).not.toHaveProperty("note");
      expect(large).toMatchObject({ seats: 90, to: 23 });

      expect(
        [large.name, large.tags, large.note].map((one) => one?.length),
      ).toEqual([40, 10, 9]);
    }
  });

  test("what nobody can follow says that a rule refused it, and what helps", () => {
    const Cart = z
      .object({ id: z.string(), total: z.int(), sum: z.int() })
      .refine(({ total, sum }) => sum === total * 7919 + 13, "Wrong sum");

    const { make } = new Faux({ read, from: { Cart } }).scene();

    expect(() => make(Cart, { total: 5 })).toThrow(
      "This cart is not one its schema takes: Wrong sum. If that is a rule over several fields, say how one follows from the others with `about(Cart, { fields })`.",
    );

    const { make: right } = new Faux({
      read,
      from: { Cart },
      about: [
        about(Cart, { fields: { sum: ({ total }) => total * 7919 + 13 } }),
      ],
    }).scene();

    expect(right(Cart, { total: 5 }).sum).toBe(39_608);
  });
});

describe("a rule that is hard to meet", () => {
  const Trip = z
    .object({
      id: z.string(),
      title: z.string(),
      tags: z.array(z.string()),
      from: z.int().min(0).max(50),
      to: z.int().min(0).max(50),
    })
    .refine(({ from, to }) => from < to);

  const faux = new Faux({ read, from: { Trip } });

  test("changes nothing that somebody did not touch", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const { make } = faux.scene({ seed });
      const one = make(Trip);

      expect(make(Trip, one, { from: 49 })).toEqual({
        ...one,
        from: 49,
        to: 50,
      });
    }
  });

  test("leaves what a function was shown", () => {
    for (let seed = 0; seed < 60; seed += 1) {
      const { title, tags } = faux
        .scene({ seed })
        .make(Trip, ({ title: shown }) => ({ from: 49, tags: [shown] }));

      expect(tags).toEqual([title]);
    }
  });

  test("leaves the smallest one small", () => {
    const Rare = z
      .object({
        id: z.string(),
        tags: z.array(z.string()),
        size: z.int().min(0).max(60),
      })
      .refine(({ size }) => size === 37);

    const rare = new Faux({ read, from: { Rare } });

    for (let seed = 0; seed < 30; seed += 1) {
      expect(rare.scene({ seed }).make.smallest(Rare).tags).toEqual([]);
    }
  });
});

describe("what a rule may ask for is any of the things that were said", () => {
  const Signup = z
    .object({
      id: z.string(),
      nick: z.string(),
      password: z.string(),
      confirm: z.string(),
    })
    .refine(({ password, confirm }) => password === confirm);

  test("in any order", () => {
    const Range = z
      .object({ id: z.string(), price: z.int(), from: z.int(), to: z.int() })
      .refine(({ from, to }) => from < to);

    const faux = new Faux({ read, from: { Signup, Range } });

    for (let seed = 0; seed < 30; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Signup, { nick: "ada", password: "secret" }).confirm).toBe(
        "secret",
      );

      expect(make(Range, { price: 5, from: 100_000 }).to).toBeGreaterThan(
        100_000,
      );
    }
  });

  test("also in a part, or around it", () => {
    const Offer = z
      .object({
        id: z.string(),
        period: z
          .object({ from: z.date(), to: z.date() })
          .refine(({ from, to }) => from < to),
        validUntil: z.date(),
      })
      .refine(({ period, validUntil }) => period.to < validUntil);

    const faux = new Faux({ read, from: { Offer } });
    const early = new Date("2020-01-01T00:00:00Z");
    const late = new Date("2090-01-01T00:00:00Z");

    for (let seed = 0; seed < 30; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(
        make(Offer, { validUntil: early }).period.to.getTime(),
      ).toBeLessThan(early.getTime());

      expect(
        make(Offer, { period: { to: late } }).validUntil.getTime(),
      ).toBeGreaterThan(late.getTime());
    }
  });

  test("also in a part that comes after it, whatever the order of its fields", () => {
    const Offer = z
      .object({
        id: z.string(),
        announced: z.date(),
        period: z
          .object({ to: z.date(), from: z.date() })
          .refine(({ from, to }) => from < to),
      })
      .refine(({ announced, period }) => announced < period.from);

    const faux = new Faux({ read, from: { Offer } });
    const announced = new Date("2090-01-01T00:00:00Z");

    for (let seed = 0; seed < 30; seed += 1) {
      const { period } = faux.scene({ seed }).make(Offer, { announced });

      expect(period.from.getTime()).toBeGreaterThan(announced.getTime());
    }
  });
});

test("a time without a zone is the same everywhere, and written like the one that was said", () => {
  const { TZ } = process.env;

  const makeAll = (zone: string) => {
    vi.stubEnv("TZ", zone);

    return [{}, { precision: -1 }].map((options) => {
      const Moment = z.iso.datetime({ local: true, ...options });

      const Shift = z
        .object({ id: z.string(), from: Moment, to: Moment })
        .refine(({ from, to }) => from < to);

      const from =
        "precision" in options ? "2090-01-01T09:00" : "2090-01-01T09:00:00";

      return new Faux({ read, from: { Shift } }).scene().make(Shift, { from })
        .to;
    });
  };

  const all = ["UTC", "America/New_York", "Asia/Tokyo"].map(makeAll);

  vi.stubEnv("TZ", TZ);

  expect(all).toEqual(
    all.map(() => ["2090-01-01T10:00:00", "2090-01-01T10:00"]),
  );
});
