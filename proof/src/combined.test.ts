import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = Array.from({ length: 60 }, (_, seed) => seed);
const HOUR = 3_600_000;
const id = z.string();

const sum = (numbers: number[]) => numbers.reduce((all, one) => all + one, 0);

const Shift = z
  .object({ start: z.date(), end: z.date() })
  .refine(({ start, end }) => {
    const long = end.getTime() - start.getTime();

    return long > 0 && long <= 8 * HOUR;
  });

describe("a count of what is in a list", () => {
  const Page = z
    .object({ id, count: z.int().min(0), items: z.array(z.string()) })
    .refine(({ count, items }) => count === items.length);

  const faux = new Faux({ read: zod(), from: { Page } });

  test("is no reason for an empty one", () => {
    const counts = SEEDS.map(
      (seed) => faux.scene({ seed }).make.largest(Page).count,
    );

    expect(counts).not.toContain(0);
    expect(counts.filter((count) => count === 50).length).toBeGreaterThan(50);
  });

  test("is met by what a test says", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });

      expect(make(Page, { items: ["a", "b", "c"] }).count).toBe(3);
    }
  });
});

describe("a rule in a part of something that has a rule, too", () => {
  test("where the outer one is a total", () => {
    const Plan = z
      .object({
        id,
        hours: z.array(z.int().min(1)).min(1),
        total: z.int(),
        shifts: z.array(Shift).min(1),
      })
      .refine(({ total, hours }) => total === sum(hours));

    const faux = new Faux({ read: zod(), from: { Plan } });

    for (const seed of SEEDS) {
      expect(faux.scene({ seed }).make(Plan).shifts).not.toEqual([]);
    }
  });

  test("where the outer one is met by chance", () => {
    const Plan = z
      .object({
        id,
        from: z.date(),
        to: z.date(),
        shifts: z.array(Shift).min(1),
      })
      .refine(({ from, to }) => from < to);

    const faux = new Faux({ read: zod(), from: { Plan } });

    for (const seed of SEEDS) {
      expect(faux.scene({ seed }).make(Plan).shifts).not.toEqual([]);
    }
  });

  test("and each of them has a length of its own where chance is enough", () => {
    const Range = z
      .object({ from: z.date(), to: z.date() })
      .refine(({ from, to }) => from < to);

    const Plan = z.object({ id, ranges: z.array(Range).length(40) });
    const faux = new Faux({ read: zod(), from: { Plan } });

    for (const seed of SEEDS) {
      const lengths = faux
        .scene({ seed })
        .make(Plan)
        .ranges.map(({ from, to }) => to.getTime() - from.getTime());

      expect(new Set(lengths).size).toBeGreaterThan(20);
    }
  });

  test("in a hundred and fifty of them", () => {
    const Plan = z.object({ id, shifts: z.array(Shift).length(150) });
    const faux = new Faux({ read: zod(), from: { Plan } });

    for (const seed of SEEDS.slice(0, 3)) {
      expect(faux.scene({ seed }).make(Plan).shifts).toHaveLength(150);
    }
  });
});

describe("the same one, a moment later", () => {
  const Page = z
    .object({ id, note: id, main: id, all: z.array(z.string()).min(1) })
    .refine(({ all, main }) => all.includes(main));

  const Total = z
    .object({ id, note: id, parts: z.array(z.int()).min(1), total: z.int() })
    .refine(({ parts, total }) => total === sum(parts));

  const Next = z
    .object({ id, note: id, page: z.int(), next: z.int() })
    .refine(({ page, next }) => next === page + 1);

  const Span = z
    .object({ id, note: id, from: z.int(), to: z.int() })
    .refine(({ from, to }) => Math.abs(from + to - 90) <= 2);

  const faux = new Faux({ read: zod(), from: { Page, Total, Next, Span } });

  test("meets the rule with what is said now, and keeps what was said before", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });

      const page = make(Page, { note: "mine", all: ["a", "b"] });
      const total = make(Total, { note: "mine", parts: [1, 2] });
      const next = make(Next, { note: "mine" });
      const span = make(Span, { note: "mine", from: 50, to: 40 });

      const later = [
        make(Page, page, { all: ["de", "en"] }),
        make(Total, total, { parts: [30, 4] }),
        make(Next, next, { page: 700 }),
        make(Span, span, { from: 60 }),
      ];

      expect(later.map(({ note }) => note)).toEqual(later.map(() => "mine"));
    }
  });

  test("gives up what was said before only where the rule is about it", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });
      const next = make(Next, { note: "mine", next: 6 });

      expect(make(Next, next, { page: 700 })).toMatchObject({
        note: "mine",
        next: 701,
      });
    }
  });
});

describe("a function, and a rule that not every try meets", () => {
  const Order = z
    .object({
      id,
      status: z.enum(["OPEN", "PAID", "LOST"]),
      kind: z.enum(["X", "Y", "Z"]),
      note: id,
    })
    .refine(({ status, kind }) => status === "PAID" && kind === "Y");

  test("is shown what there is in the end, and nothing of its own answer", () => {
    const faux = new Faux({ read: zod(), from: { Order } });

    for (const seed of SEEDS) {
      const { note } = faux
        .scene({ seed })
        .make(Order, ({ status, kind, note: old }) => ({
          note: `${old}, ${status} ${kind}`,
        }));

      expect(note).toMatch(/^note \d+, PAID Y$/);
    }
  });
});

test("a total says nothing of the customer next to it", () => {
  const Customer = z.object({ id: id.brand("CustomerId"), visits: z.int() });

  const Order = z
    .object({
      id,
      parts: z.array(z.int()).min(1),
      customer: Customer,
      total: z.int(),
    })
    .refine(({ parts, total }) => total === sum(parts));

  const faux = new Faux({ read: zod(), from: { Customer, Order } });

  for (const seed of SEEDS) {
    const { make, made } = faux.scene({ seed });
    const { customer } = make(Order);

    expect(made(Customer)).toEqual([customer]);
  }
});

test("a function is shown the very ids of the end, also where that takes many tries", () => {
  const MemberId = z.string().brand("MemberId");
  const Member = z.object({ id: MemberId, name: z.string() });

  const kind = z.enum(["A", "B", "C"]);

  const Team = z
    .object({ id, memberId: MemberId, members: z.array(MemberId) })
    .extend({ one: kind, two: kind })
    .refine(({ one, two }) => `${one}${two}` === "AB")
    .refine(({ members, memberId }) => members.includes(memberId));

  const faux = new Faux({ read: zod(), from: { MemberId, Member, Team } });

  for (const seed of SEEDS) {
    const shown: object[] = [];

    const team = faux.scene({ seed }).make(Team, (one) => {
      shown.push(one);

      return {};
    });

    expect(shown.at(-1)).toEqual(team);
  }
});

describe("two rules on one object that chance never meets", () => {
  const Window = Shift.shape;

  const isShort = ({ start, end }: z.output<typeof Shift>) =>
    Shift.safeParse({ start, end }).success;

  test("a total and a time", () => {
    const Order = z
      .object({ id, ...Window, parts: z.array(z.int()).min(1), total: z.int() })
      .refine(({ parts, total }) => total === sum(parts))
      .refine(isShort);

    const faux = new Faux({ read: zod(), from: { Order } });

    for (const seed of SEEDS) {
      expect(isShort(faux.scene({ seed }).make(Order))).toBe(true);
    }
  });

  test("a password and a time", () => {
    const Login = z
      .object({ id, ...Window, password: id, again: id })
      .refine(({ password, again }) => password === again)
      .refine(isShort);

    const faux = new Faux({ read: zod(), from: { Login } });

    for (const seed of SEEDS) {
      expect(isShort(faux.scene({ seed }).make(Login))).toBe(true);
    }
  });

  test("one of a list and a time", () => {
    const Page = z
      .object({ id, ...Window, main: id, all: z.array(z.string()) })
      .refine(({ main, all }) => all.includes(main))
      .refine(isShort);

    const faux = new Faux({ read: zod(), from: { Page } });

    for (const seed of SEEDS) {
      expect(isShort(faux.scene({ seed }).make(Page))).toBe(true);
    }
  });
});

test("a rule over something else brings nobody new after share", () => {
  const MemberId = z.string().brand("MemberId");
  const Member = z.object({ id: MemberId, name: z.string() });

  const Doc = z
    .object({
      id,
      ownerId: MemberId,
      editorId: MemberId,
      kind: z.enum(["A", "B", "C", "D", "E", "F", "G", "H"]),
    })
    .refine(({ kind }) => kind === "G");

  const faux = new Faux({ read: zod(), from: { Member, Doc } });

  for (const seed of SEEDS) {
    const { make, share, made } = faux.scene({ seed });
    const member = share(Member);

    expect(make(Doc)).toMatchObject({
      ownerId: member.id,
      editorId: member.id,
    });

    expect(made(Member)).toEqual([member]);
  }
});

describe("two of a few values that go together", () => {
  test("where only one pair is right", () => {
    const Part = z
      .object({
        status: z.enum(["OPEN", "PAID", "LOST"]),
        kind: z.enum(["X", "Y", "Z"]),
      })
      .refine(({ status, kind }) => status === "PAID" && kind === "Y");

    const Order = z.object({ id, parts: z.array(Part).length(6) });
    const faux = new Faux({ read: zod(), from: { Order } });

    for (const seed of SEEDS) {
      expect(faux.scene({ seed }).make(Order).parts).toHaveLength(6);
    }
  });

  test("where they are not the same", () => {
    const Way = z
      .object({ from: z.enum(["A", "B"]), to: z.enum(["A", "B"]) })
      .refine(({ from, to }) => from !== to);

    const Trip = z.object({ id, ways: z.array(Way).length(12) });
    const faux = new Faux({ read: zod(), from: { Trip } });

    for (const seed of SEEDS) {
      expect(faux.scene({ seed }).make(Trip).ways).toHaveLength(12);
    }
  });
});

test("where the largest one takes all tries, there is a usual one", () => {
  const kind = z.enum(["A", "B", "C"]);

  const Step = z
    .object({ from: kind, to: kind, by: kind, at: kind })
    .refine(({ from, to, by, at }) => from !== to && by === "A" && at === "B");

  const Way = z.object({
    id,
    steps: z
      .array(Step)
      .min(1)
      .max(50)
      .refine((steps) =>
        steps.slice(1).every(({ from }, at) => from === steps.at(at)?.to),
      ),
  });

  const faux = new Faux({ read: zod(), from: { Way } });

  for (const seed of SEEDS.slice(0, 20)) {
    expect(faux.scene({ seed }).make.largest(Way).steps).not.toEqual([]);
  }
});

test("a rule that takes many tries leaves the rest of the smallest one as small as it was", () => {
  const kind = z.enum(["A", "B", "C", "D"]);

  const Ticket = z
    .object({ id, low: z.int(), high: z.int() })
    .extend({ one: kind, two: kind, three: kind })
    .refine(({ one, two, three }) => `${one}${two}${three}` === "DBC");

  const faux = new Faux({ read: zod(), from: { Ticket } });

  for (const seed of SEEDS) {
    expect(faux.scene({ seed }).make.smallest(Ticket)).toEqual({
      id: "ticket-1",
      low: 0,
      high: 0,
      one: "D",
      two: "B",
      three: "C",
    });
  }
});

test("the last one of a long enum is found in one round", () => {
  const codes = Array.from({ length: 100 }, (_, number) => `code ${number}`);
  let asked = 0;

  const Coupon = z.object({ id, code: z.enum(codes) }).refine(({ code }) => {
    asked += 1;

    return code === codes.at(-1);
  });

  const faux = new Faux({ read: zod(), from: { Coupon } });

  for (const seed of SEEDS) {
    asked = 0;

    expect(faux.scene({ seed }).make(Coupon).code).toBe("code 99");
    expect(asked).toBeLessThanOrEqual(codes.length + 5);
  }
});

describe("a rule between something and the one that it belongs to", () => {
  const GuardId = z.string().brand("GuardId");

  const Guard = z.object({
    id: GuardId,
    name: z.string(),
    visits: z.int().min(0).max(1000),
    ...Shift.shape,
  });

  const OnDuty = Guard.omit({ name: true });

  const isShift = ({ start, end }: z.output<typeof Shift>) =>
    Shift.safeParse({ start, end }).success;

  const Alarm = z
    .object({ id, at: z.date(), by: OnDuty })
    .refine(({ at, by }) => isShift({ start: by.start, end: at }));

  const Visit = z
    .object({ id, from: z.date(), to: z.date(), by: OnDuty })
    .refine(({ from, to }) => isShift({ start: from, end: to }));

  const Report = z.object({ id, by: OnDuty.refine(isShift) });

  const Total = z
    .object({ id, hours: z.array(z.int().min(1)).min(1), by: OnDuty })
    .refine(({ hours, by }) => sum(hours) === by.visits);

  const faux = new Faux({
    read: zod(),
    from: { GuardId, Guard, Alarm, Report, Total, Visit },
  });

  for (const [name, schema] of Object.entries({ Alarm, Report, Total })) {
    test(`finds somebody who is like that: ${name}`, () => {
      for (const seed of SEEDS) {
        const { make, made } = faux.scene({ seed });
        const all = [make(schema), make(schema)];

        expect(made(Guard)).toMatchObject(all.map(({ by }) => by));
      }
    });
  }

  test("nobody who was there before changes", () => {
    for (const seed of SEEDS) {
      const { make, made, share } = faux.scene({ seed });
      const guard = share(Guard);

      expect(make(Visit).by.id).toBe(guard.id);
      expect(made(Guard)).toEqual([guard]);
    }
  });

  test("somebody who is there and cannot be like that is refused, also with something new of them", () => {
    for (const seed of SEEDS.slice(0, 10)) {
      const { make, made } = faux.scene({ seed });
      const guard = make(Guard);

      expect(() => make(Report, { by: { id: guard.id, visits: 7 } })).toThrow(
        expect.objectContaining({ code: "REFUSED" }),
      );

      expect(made(Guard)).toEqual([guard]);
    }
  });

  test("others next to a rule that takes many tries do not use them up", () => {
    const kind = z.enum(["X", "Y", "Z"]);

    const Night = z
      .object({ id, one: kind, two: kind, guards: z.array(Guard) })
      .extend(Shift.shape)
      .refine(isShift)
      .refine(({ one, two }) => `${one}${two}` === "ZY");

    const nights = new Faux({ read: zod(), from: { GuardId, Guard, Night } });

    const met = SEEDS.slice(0, 20).flatMap((seed) => {
      const { make, made } = nights.scene({ seed });

      try {
        make(Night);
      } catch {
        return [];
      }

      return made(Night);
    });

    expect(met.length).toBeGreaterThanOrEqual(19);
  });

  test("what was said of them stays", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });

      expect([
        make(Total, { by: { visits: 7 } }).by.visits,
        make(Report, { by: { visits: 8 } }).by.visits,
      ]).toEqual([7, 8]);
    }
  });
});
