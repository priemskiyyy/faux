import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { BigDecimal, DateTime, Duration, Schema } from "effect";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = Array.from({ length: 60 }, (_, seed) => seed);
const id = z.string();
const HOUR = 3_600_000;
const FIVE = BigDecimal.fromBigInt(5n);

const sum = (numbers: number[]) => numbers.reduce((all, one) => all + one, 0);

const Period = z
  .object({ from: z.date(), to: z.date() })
  .refine(({ from, to }) => from < to);

const SignUp = z
  .object({
    id,
    email: z.email(),
    password: z.string().min(8),
    confirm: z.string(),
  })
  .refine(({ password, confirm }) => password === confirm);

const Budget = z
  .object({ id, min: z.int(), max: z.int() })
  .refine(({ min, max }) => min <= max);

/** The rules over several fields that people write most often. */
const rules = {
  "one date before the other": z
    .object({ id, from: z.date(), to: z.date() })
    .refine(({ from, to }) => from < to),
  "one date before the other, in a part": z.object({ id, period: Period }),
  "one date before the other, as a text": z
    .object({ id, from: z.iso.date(), to: z.iso.date() })
    .refine(({ from, to }) => from < to),
  "one moment before the other, as a text": z
    .object({ id, startsAt: z.iso.datetime(), endsAt: z.iso.datetime() })
    .refine(({ startsAt, endsAt }) => startsAt < endsAt),
  "the password again": SignUp,
  "a code again": z
    .object({
      id,
      code: z.string().regex(/^[A-Z]{3}-\d{4}$/),
      again: z.string().regex(/^[A-Z]{3}-\d{4}$/),
    })
    .refine(({ code, again }) => code === again),
  "the same number": z
    .object({ id, ordered: z.int(), paid: z.int() })
    .refine(({ ordered, paid }) => ordered === paid),
  "a range": Budget,
  "a range that is never empty": z
    .object({ id, min: z.int(), max: z.int() })
    .refine(({ min, max }) => min < max),
  "one a few hours after the other": z
    .object({ id, start: z.date(), end: z.date() })
    .refine(({ start, end }) => {
      const long = end.getTime() - start.getTime();

      return long > 0 && long <= 8 * HOUR;
    }),
  "one a few hours after the other, as a text": z
    .object({ id, start: z.iso.datetime(), note: id, end: z.iso.datetime() })
    .refine(({ start, end }) => {
      const long = Date.parse(end) - Date.parse(start);

      return long > 0 && long <= 8 * HOUR;
    }),
  "one a few hours before the other": z
    .object({ id, end: z.date(), start: z.date() })
    .refine(({ start, end }) => {
      const long = end.getTime() - start.getTime();

      return long > 0 && long <= 8 * HOUR;
    }),
  "three after each other, and all of them soon": z
    .object({ id, start: z.date(), pause: z.date(), end: z.date() })
    .refine(({ start, pause, end }) => {
      const long = end.getTime() - start.getTime();

      return start < pause && pause < end && long <= 90 * 24 * HOUR;
    }),
  "a range that is small": z
    .object({ id, min: z.int(), max: z.int() })
    .refine(({ min, max }) => max > min && max - min <= 10),
  "a quarter of an hour at the latest": z
    .object({ id, start: z.date(), end: z.date() })
    .refine(({ start, end }) => {
      const long = end.getTime() - start.getTime();

      return long > 0 && long <= HOUR / 4;
    }),
  "a day after the other, and a date between them that is not part of it": z
    .object({ id, from: z.date(), createdAt: z.date(), to: z.date() })
    .refine(({ from, to }) => to.getTime() - from.getTime() === 24 * HOUR),
  "a few hours after the other, and three dates between them": z
    .object({
      id,
      from: z.date(),
      createdAt: z.date(),
      sentAt: z.date(),
      readAt: z.date(),
      to: z.date(),
    })
    .refine(({ from, to }) => {
      const long = to.getTime() - from.getTime();

      return long >= HOUR && long <= 3 * HOUR;
    }),
  "the next number, and another one between them": z
    .object({ id, page: z.int(), size: z.int(), next: z.int() })
    .refine(({ page, next }) => next === page + 1),
  "one of the list that comes after it": z
    .object({ id, main: id, all: z.array(id).min(1) })
    .refine(({ main, all }) => all.includes(main)),
  "a whole that is the sum of its parts": z
    .object({
      id,
      whole: z.number(),
      parts: z.array(z.object({ part: z.int().min(1) })),
    })
    .refine(({ whole, parts }) => whole === sum(parts.map(({ part }) => part))),
  "the sum of a list of numbers": z
    .object({ id, scores: z.array(z.int().min(0)).min(2), total: z.int() })
    .refine(({ scores, total }) => total === sum(scores)),
  "a total of prices and counts": z
    .object({
      id,
      total: z.int(),
      lines: z
        .array(z.object({ id, count: z.int().min(1), price: z.int().min(1) }))
        .min(1),
    })
    .refine(
      ({ total, lines }) =>
        total === sum(lines.map(({ count, price }) => count * price)),
    ),
  "the same number, next to a list of numbers": z
    .object({ id, scores: z.array(z.int()), ordered: z.int(), paid: z.int() })
    .refine(({ ordered, paid }) => ordered === paid),
  "two that differ": z
    .object({ id, from: z.enum(["A", "B"]), to: z.enum(["A", "B"]) })
    .refine(({ from, to }) => from !== to),
  "one of two": z
    .object({ id, email: z.email().optional(), phone: z.e164().optional() })
    .refine(
      ({ email, phone }) => (email === undefined) !== (phone === undefined),
    ),
  "one that only counts with another": z
    .object({ id, isPaid: z.boolean(), paidAt: z.date().nullable() })
    .refine(({ isPaid, paidAt }) => isPaid === (paidAt !== null)),
};

describe("a rule over several fields", () => {
  // In parts, because some of them take many tries, and a busy machine has to be in time, too.
  const parts = [SEEDS.slice(0, 20), SEEDS.slice(20, 40), SEEDS.slice(40)];

  for (const [name, One] of Object.entries(rules)) {
    test.each(parts)(`${name}, from seed %i on`, (...seeds) => {
      const faux = new Faux({ read: zod(), from: { One } });

      for (const seed of seeds) {
        const { make } = faux.scene({ seed });

        for (const one of [make(One), make.smallest(One), make.largest(One)]) {
          expect(One.safeParse(one).error).toBeUndefined();
        }
      }
    });
  }

  test("with Effect", () => {
    const Stay = Schema.Struct({
      id: Schema.String,
      from: Schema.Date,
      to: Schema.Date,
      code: Schema.String,
      again: Schema.String,
    }).check(
      Schema.makeFilter(({ from, to, code, again }) => {
        if (code !== again) {
          return false;
        }

        return from < to;
      }),
    );

    const Part = Schema.Struct({ id: Schema.String, stay: Stay });
    const isPart = Schema.is(Part);
    const faux = new Faux({ read: effect(), from: { Part } });

    // Nobody can meet two rules at once every time, so this one is asked for them one after the other.
    for (const seed of SEEDS) {
      expect(isPart(faux.scene({ seed }).make(Part))).toBe(true);
    }
  });
});

describe("a rule over values of Effect", () => {
  const Moment = Schema.Struct({
    id: Schema.String,
    from: Schema.DateTimeUtc,
    to: Schema.DateTimeUtc,
  }).check(
    Schema.makeFilter(({ from, to }) => {
      const long = DateTime.toEpochMillis(to) - DateTime.toEpochMillis(from);

      return long > 0 && long <= 8 * HOUR;
    }),
  );

  const Break = Schema.Struct({
    id: Schema.String,
    short: Schema.Duration,
    long: Schema.Duration,
  }).check(
    Schema.makeFilter(({ short, long }) => {
      const more = Duration.toMillis(long) - Duration.toMillis(short);

      return more > 0 && more <= HOUR;
    }),
  );

  const Price = Schema.Struct({
    id: Schema.String,
    net: Schema.BigDecimal,
    gross: Schema.BigDecimal,
  }).check(
    Schema.makeFilter(({ net, gross }) => {
      const tax = BigDecimal.subtract(gross, net);

      return BigDecimal.isPositive(tax) && BigDecimal.isLessThan(tax, FIVE);
    }),
  );

  const faux = new Faux({ read: effect(), from: { Moment, Break, Price } });

  test("is met without a word", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });

      expect(() => make(Moment)).not.toThrow();
      expect(() => make(Break)).not.toThrow();
      expect(() => make(Price)).not.toThrow();
    }
  });

  test("is met by what comes right after the one that you say, or right before", () => {
    const { make } = faux.scene();
    const noon = DateTime.makeUnsafe("2090-05-02T12:00:00Z");
    const day = Duration.hours(24);
    const much = BigDecimal.fromBigInt(5000n);

    expect(DateTime.formatIso(make(Moment, { from: noon }).to)).toBe(
      "2090-05-02T13:00:00.000Z",
    );

    expect(DateTime.formatIso(make(Moment, { to: noon }).from)).toBe(
      "2090-05-02T11:00:00.000Z",
    );

    expect(Duration.isGreaterThan(make(Break, { short: day }).long, day)).toBe(
      true,
    );

    expect(
      BigDecimal.isGreaterThan(make(Price, { net: much }).gross, much),
    ).toBe(true);
  });
});

describe("a rule, and what a test says", () => {
  const { make } = new Faux({ read: zod(), from: { SignUp, Budget } }).scene();

  test("goes for the field next to it, too", () => {
    expect(make(SignUp, { password: "open sesame" }).confirm).toBe(
      "open sesame",
    );

    expect(make(Budget, { min: 5000 }).max).toBeGreaterThanOrEqual(5000);
  });

  test("goes for one that has to be in a list, too", () => {
    const Page = z
      .object({ id, main: id, size: z.int(), all: z.array(id) })
      .refine(({ main, all }) => all.includes(main));

    const Offer = z
      .object({ id, best: z.int(), prices: z.array(z.int()) })
      .refine(({ best, prices }) => prices.includes(best));

    const faux = new Faux({ read: zod(), from: { Page, Offer } });

    for (const seed of SEEDS) {
      const scene = faux.scene({ seed });

      expect(["de", "en", "fr"]).toContain(
        scene.make(Page, { all: ["de", "en", "fr"] }).main,
      );

      expect([5, 70]).toContain(scene.make(Offer, { prices: [5, 70] }).best);
    }
  });

  test("is never changed for it", () => {
    expect(() => make(SignUp, { password: "a", confirm: "b" })).toThrow(
      "This signUp is not one its schema takes",
    );
  });
});

test("without a rule every text says which field it is", () => {
  const Form = z.object({ id, password: z.string(), confirm: z.string() });
  const { make } = new Faux({ read: zod(), from: { Form } }).scene();

  expect(make(Form)).toEqual({
    id: "form-1",
    password: "password 1",
    confirm: "confirm 1",
  });
});

describe("a rule that hardly any try meets", () => {
  const Node = z.object({
    get up() {
      return Node.optional();
    },
    get down() {
      return Node.optional();
    },
    get left() {
      return Node.optional();
    },
    get right() {
      return z.array(Node).optional();
    },
  });

  const Plain = z.object({
    id,
    body: z.array(Node),
    size: z.int().min(1).max(12),
  });

  const Message = Plain.refine(({ size }) => size === 7);

  const countNodes = (nodes: z.output<typeof Node>[]): number => {
    const inner = nodes.flatMap(({ up, down, left, right = [] }) =>
      [up, down, left, ...right].filter((one) => one !== undefined),
    );

    if (nodes.length === 0) {
      return 0;
    }

    return nodes.length + countNodes(inner);
  };

  // Each try lets lists grow, because a rule may ask for more. Below the rule that would be more of more of more.
  test("does not let a tree grow without end", () => {
    const faux = new Faux({ read: zod(), from: { Message } });
    const plain = new Faux({ read: zod() }).scene().make.largest(Plain);
    const most = countNodes(plain.body);

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = faux.scene({ seed });

      const messages = [
        make(Message),
        make.smallest(Message),
        make.largest(Message),
      ];

      for (const { body } of messages) {
        expect(countNodes(body)).toBeLessThanOrEqual(most);
      }
    }
  });
});

test("the last of sixty values, six times in one fake", () => {
  const kinds = Array.from({ length: 60 }, (_, at) => `KIND_${at}`);

  const Part = z
    .object({ kind: z.enum(kinds) })
    .refine(({ kind }) => kind === "KIND_41");

  const Lamp = z.object({ id: z.string(), parts: z.array(Part).length(6) });
  const faux = new Faux({ read: zod(), from: { Lamp } });

  for (let seed = 0; seed < 20; seed += 1) {
    const { parts } = faux.scene({ seed }).make(Lamp);

    expect(new Set(parts.map(({ kind }) => kind))).toEqual(
      new Set(["KIND_41"]),
    );
  }
});

test("the last of sixty values, in each of a hundred and fifty rows of one call", () => {
  const kinds = Array.from({ length: 60 }, (_, at) => `KIND_${at}`);

  const Step = z.object({
    id: z.string(),
    part: z
      .object({ kind: z.enum(kinds) })
      .refine(({ kind }) => kind === "KIND_41"),
  });

  const Flow = z.object({ id: z.string(), steps: z.array(Step).length(150) });
  const faux = new Faux({ read: zod(), from: { Step, Flow } });

  for (let seed = 0; seed < 5; seed += 1) {
    const { make, made } = faux.scene({ seed });

    make(Flow);

    expect(made(Step)).toHaveLength(150);
  }
});

test("the last of sixty values, in each of a hundred and fifty parts of one fake", () => {
  const kinds = Array.from({ length: 60 }, (_, at) => `KIND_${at}`);

  const Step = z
    .object({ kind: z.enum(kinds) })
    .refine(({ kind }) => kind === "KIND_41");

  const Flow = z.object({ id: z.string(), steps: z.array(Step).length(150) });
  const faux = new Faux({ read: zod(), from: { Flow } });

  for (let seed = 0; seed < 5; seed += 1) {
    expect(faux.scene({ seed }).make(Flow).steps).toHaveLength(150);
  }
});

describe("what can never be right takes no tries from the rest", () => {
  const kinds = Array.from({ length: 60 }, (_, at) => `KIND_${at}`);

  const Shift = z
    .object({ from: z.date(), to: z.date() })
    .refine(({ from, to }) => to.getTime() - from.getTime() === HOUR);

  const Part = z
    .object({ kind: z.enum(kinds) })
    .refine(({ kind }) => kind === "KIND_41");

  test("the wrong ones of sixty states", () => {
    const Step = z
      .union(kinds.map((kind) => z.object({ is: z.literal(kind) })))
      .refine((step) => step.is === "KIND_41");

    const Flow = z.object({
      id,
      steps: z.array(Step).length(20),
      shift: Shift,
    });

    const faux = new Faux({ read: zod(), from: { Flow } });

    for (let seed = 0; seed < 20; seed += 1) {
      expect(faux.scene({ seed }).make(Flow).steps).toHaveLength(20);
    }
  });

  test("ninety parts without a neighbor that could help", () => {
    const Never = z.object({ note: z.string() }).refine(() => false);

    const Lamp = z.object({
      id,
      nevers: z.array(z.union([Never, z.null()])).length(90),
      shift: Shift,
    });

    const faux = new Faux({ read: zod(), from: { Lamp } });

    for (let seed = 0; seed < 5; seed += 1) {
      const { nevers } = faux.scene({ seed }).make(Lamp);

      expect(new Set(nevers)).toEqual(new Set([null]));
    }
  });

  test("ninety parts with many neighbors that could", () => {
    const Never = z
      .object({ from: z.date(), to: z.date() })
      .refine(() => false);

    const Lamp = z.object({
      id,
      nevers: z.array(z.union([Never, z.null()])).length(90),
      part: Part,
    });

    const faux = new Faux({ read: zod(), from: { Lamp } });

    for (let seed = 0; seed < 5; seed += 1) {
      const { nevers } = faux.scene({ seed }).make(Lamp);

      expect(new Set(nevers)).toEqual(new Set([null]));
    }
  });
});

test("after many tries only what this state has is there", () => {
  const Rare = z
    .discriminatedUnion("status", [
      z.object({
        id,
        status: z.literal("OPEN"),
        size: z.int(),
        note: z.string(),
      }),
      z.object({ id, status: z.literal("PAID"), size: z.int(), sum: z.int() }),
    ])
    .refine(({ size }) => size === 37);

  const faux = new Faux({ read: zod(), from: { Rare } });

  for (let seed = 0; seed < 40; seed += 1) {
    const one = faux.scene({ seed }).make(Rare);
    const own = one.status === "OPEN" ? "note" : "sum";

    expect(Object.keys(one)).toEqual(["id", "status", "size", own]);
  }
});

describe("a rule for two different ones", () => {
  const CustomerId = z.string();
  const Customer = z.object({ id: CustomerId, name: z.string() });

  const Transfer = z
    .object({
      id,
      fromId: CustomerId,
      toId: CustomerId,
      title: z.string(),
    })
    .refine(({ fromId, toId }) => fromId !== toId);

  const faux = new Faux({
    read: zod(),
    from: { CustomerId, Customer, Transfer },
    about: [about(Transfer, { links: { fromId: Customer, toId: Customer } })],
  });

  test("is met with a shared one, who is one of the two", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, share } = faux.scene({ seed });
      const ada = share(Customer);
      const { fromId, toId } = make(Transfer);

      expect([fromId, toId]).toContain(ada.id);
    }
  });

  test("is met with a shared one where you say the other one", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, share } = faux.scene({ seed });
      const ada = share(Customer);
      const bob = make(Customer);

      expect(make(Transfer, { toId: bob.id }).fromId).toBe(ada.id);
      expect(make(Transfer, { fromId: bob.id }).toId).toBe(ada.id);
      expect(make(Transfer, { toId: ada.id }).fromId).not.toBe(ada.id);
    }
  });

  test("is met where a function looks at them, too", () => {
    const state = { id, payerId: CustomerId, customer: Customer };

    const Payment = z
      .discriminatedUnion("status", [
        z.object({ ...state, status: z.literal("OPEN"), title: z.string() }),
        z.object({ ...state, status: z.literal("PAID"), title: z.string() }),
      ])
      .refine(({ payerId, customer }) => payerId !== customer.id);

    const payments = new Faux({
      read: zod(),
      from: { CustomerId, Customer, Payment },
      about: [about(Payment, { links: { payerId: Customer } })],
    });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, share } = payments.scene({ seed });
      const ada = share(Customer);

      const { payerId, customer, title } = make(
        Payment,
        { status: "PAID", customer: {} },
        (one) => ({ title: one.customer.name }),
      );

      expect([payerId, customer.id]).toContain(ada.id);
      expect(title).toBe(customer.name);
    }
  });
});

describe("whoever has a rule does not push away who stands next to them", () => {
  class Point extends Schema.Class<Point>("Point")({ x: Schema.Number }) {}

  const Address = z
    .object({ city: z.string(), street: z.string() })
    .refine(({ city, street }) => city !== street);

  const NEVER = z.string().refine(() => false);

  test("with Zod, and with a class of Effect", () => {
    const Row = z.object({ id, it: Address.nullable() });
    const Dot = Schema.Struct({ id: Schema.String, it: Schema.NullOr(Point) });
    const rows = new Faux({ read: zod(), from: { Row } });
    const dots = new Faux({ read: effect(), from: { Dot } });

    const seen = SEEDS.map((seed) => {
      const { make } = rows.scene({ seed });
      const other = dots.scene({ seed }).make;

      expect(make.smallest(Row).it).toBeNull();
      expect(make.largest(Row).it).not.toBeNull();
      expect(other.smallest(Dot).it).toBeNull();
      expect(other.largest(Dot).it).toBeInstanceOf(Point);

      return { row: make(Row).it === null, dot: other(Dot).it === null };
    });

    expect(new Set(seen.map(({ row }) => row))).toEqual(new Set([true, false]));
    expect(new Set(seen.map(({ dot }) => dot))).toEqual(new Set([true, false]));
  });

  test("one whose rule nobody meets makes room", () => {
    const Row = z.object({ id, it: z.union([NEVER, z.number()]) });
    const { make } = new Faux({ read: zod(), from: { Row } }).scene();

    expect(make(Row).it).toBeTypeOf("number");
    expect(make.largest(Row).it).toBeTypeOf("number");
  });
});

test("null is smaller than a word or an empty list, wherever the schema has it", () => {
  const X = Schema.Literal("x");
  const Empty = Schema.Array(X).pipe(Schema.check(Schema.isMaxLength(0)));

  const Row = Schema.Struct({
    id: Schema.String,
    first: Schema.Union([Schema.Null, X]),
    last: Schema.Union([X, Schema.Null]),
    list: Schema.Union([Empty, Schema.Null]),
  });

  const { make } = new Faux({ read: effect(), from: { Row } }).scene();

  expect(make.smallest(Row)).toMatchObject({
    first: null,
    last: null,
    list: null,
  });

  expect(make.largest(Row)).toMatchObject({ first: "x", last: "x", list: [] });
});
