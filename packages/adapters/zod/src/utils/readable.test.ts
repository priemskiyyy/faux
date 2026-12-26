import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const day = (text: string) => new Date(`${text}T09:00:00.000Z`);
const midnight = (text: string) => new Date(`${text}T00:00:00.000Z`);

const Person = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  email: z.string(),
  workEmail: z.email(),
  contact: z.email(),
  website: z.string(),
  avatarUrl: z.url(),
  profileLink: z.url(),
  href: z.string(),
  page: z.url(),
  key: z.uuid(),
  bornOn: z.iso.date(),
  seenAt: z.iso.datetime(),
  slug: z.string().regex(/^[a-z]+-\d+$/),
  shout: z.string().uppercase(),
  whisper: z.string().lowercase(),
  short: z.string().max(4),
  digits: z
    .string()
    .regex(/^\d{4}$/)
    .length(4),
  word: z.string().regex(/^[a-z]+$/),
  customer: z.string().startsWith("cus_"),
  file: z.string().endsWith(".png"),
  note: z.string().includes("@@"),
  long: z.string().startsWith("a").min(9),
  essay: z.string().min(30),
  zone: z.string().refine((text) => text === "Europe/Berlin"),
  language: z.string().refine((text) => text === "en"),
  at: z.date(),
  big: z.bigint(),
  bytes: z.instanceof(Uint8Array),
  link: z.instanceof(URL),
  error: z.instanceof(Error),
  symbol: z.symbol(),
  anything: z.unknown(),
});

const make = (from: number) => {
  const scene = new Faux({ read: zod(), from: { Person } }).scene();

  return scene.make.many(Person, from).at(-1);
};

test("everything says what it is, and which one", () => {
  expect(make(2)).toEqual({
    id: "person-2",
    name: "person 2",
    title: "title 2",
    email: "person2@example.test",
    workEmail: "person2@example.test",
    contact: "contact2@example.test",
    website: "https://example.test/2",
    avatarUrl: "https://example.test/2",
    profileLink: "https://example.test/2",
    href: "https://example.test/2",
    page: "https://example.test/page/2",
    key: "bf545f2f-0000-4000-8000-000000000002",
    bornOn: "2026-01-03",
    seenAt: "2026-01-03T09:00:00.000Z",
    slug: "slug-2",
    shout: "SHOUT 2",
    whisper: "whisper 2",
    short: "sho2",
    digits: "0002",
    word: "word",
    customer: "cus_2",
    file: "2.png",
    note: "@@2",
    long: "a00000002",
    essay: "essay 2 essay 2 essay 2 essay ",
    zone: "Europe/Berlin",
    language: "en",
    at: day("2026-01-03"),
    big: 2n,
    bytes: Uint8Array.of(2),
    link: new URL("https://example.test/2"),
    error: new Error("error 2"),
    symbol: Symbol.for("symbol 2"),
    anything: "anything 2",
  });
});

describe("inside of its limits, and another one for each fake", () => {
  const list = (it: z.ZodType) => {
    const Row = z.object({ id: z.string(), it });
    const { make } = new Faux({ read: zod(), from: { Row } }).scene();

    return make.many(Row, 4).map((row) => row.it);
  };

  test("dates", () => {
    expect(list(z.date().min(midnight("2030-01-01")))).toEqual([
      midnight("2030-01-02"),
      midnight("2030-01-03"),
      midnight("2030-01-04"),
      midnight("2030-01-05"),
    ]);

    expect(list(z.date().max(midnight("1990-01-01")))).toEqual([
      midnight("1989-12-31"),
      midnight("1989-12-30"),
      midnight("1989-12-29"),
      midnight("1989-12-28"),
    ]);

    // Two days are all that there are, so they take turns.
    expect(
      list(z.date().min(midnight("2030-01-01")).max(midnight("2030-01-03"))),
    ).toEqual([
      midnight("2030-01-02"),
      midnight("2030-01-01"),
      midnight("2030-01-02"),
      midnight("2030-01-01"),
    ]);

    expect(
      list(z.date().min(midnight("2030-01-01")).min(midnight("2031-01-01"))),
    ).toContainEqual(midnight("2031-01-02"));
  });

  test("texts that have to be short", () => {
    expect(list(z.string().max(3))).toEqual(["it1", "it2", "it3", "it4"]);
    expect(list(z.string().max(1))).toEqual(["1", "2", "3", "4"]);
    expect(list(z.string().max(0))).toEqual(["", "", "", ""]);
  });

  test("bigints", () => {
    expect(list(z.bigint().min(100n))).toEqual([101n, 102n, 103n, 104n]);
    expect(list(z.bigint().min(5n).max(6n))).toEqual([6n, 5n, 6n, 5n]);
    expect(list(z.bigint().multipleOf(10n))).toEqual([10n, 20n, 30n, 40n]);
    expect(list(z.bigint().max(-1n))).toEqual([-100n, -99n, -98n, -97n]);
  });

  test("files, with a name and of the right size", () => {
    if (typeof File === "undefined") {
      return;
    }

    const files = list(z.file().mime("image/png").min(20).max(20));

    expect(
      files.map((file) => file instanceof File && [file.name, file.size]),
    ).toEqual([
      ["it-1", 20],
      ["it-2", 20],
      ["it-3", 20],
      ["it-4", 20],
    ]);
  });

  test("what goes into a set or a map is different, too", () => {
    expect(list(z.set(z.string()).size(2))).toEqual([
      new Set(["it 1001", "it 2001"]),
      new Set(["it 1002", "it 2002"]),
      new Set(["it 1003", "it 2003"]),
      new Set(["it 1004", "it 2004"]),
    ]);

    expect(list(z.map(z.string(), z.literal("X")).check(z.size(1)))[0]).toEqual(
      new Map([["it 1", "X"]]),
    );
  });

  test("templates", () => {
    const versions = list(z.templateLiteral(["v", z.int()]));

    expect(new Set(versions).size).toBe(4);

    for (const version of versions) {
      expect(version).toMatch(/^v-?\d+$/);
    }
  });

  test("a template is made of what its parts take, although Zod does not ask them", () => {
    const Dose = z.object({
      id: z.string(),
      strength: z.templateLiteral([z.int().positive().max(9), "mg"]),
      size: z.templateLiteral([z.int().min(10).max(99), z.enum(["px", "em"])]),
      grade: z.templateLiteral([
        z.literal(["A", "B"]),
        z.enum(["+", "-"]).nullable(),
      ]),
      code: z.templateLiteral([
        "no-",
        z.templateLiteral([z.int().min(3).max(5), "x"]),
      ]),
    });

    const { make } = new Faux({ read: zod(), from: { Dose } }).scene();
    const doses = make.many(Dose, 40);

    for (const dose of [...doses, make.smallest(Dose), make.largest(Dose)]) {
      expect(dose.strength).toMatch(/^[1-9]mg$/);
      expect(dose.size).toMatch(/^[1-9]\d(px|em)$/);
      expect(dose.grade).toMatch(/^[AB]([+-]|null)$/);
      expect(dose.code).toMatch(/^no-[345]x$/);
    }

    expect(make.smallest(Dose).strength).toBe("1mg");
    expect(make.largest(Dose).strength).toBe("9mg");
    expect(new Set(doses.map(({ strength }) => strength)).size).toBe(9);
  });

  test("a number in the template of an id counts, so that there is one for everybody", () => {
    const Ticket = z.object({ id: z.templateLiteral(["no-", z.int().min(1)]) });
    const { make } = new Faux({ read: zod(), from: { Ticket } }).scene();
    const ids = make.many(Ticket, 300).map(({ id }) => id);

    expect(ids.slice(0, 3)).toEqual(["no-1", "no-2", "no-3"]);
    expect(new Set(ids).size).toBe(300);
  });

  test("a token says who signed it, and how", () => {
    const [token] = list(z.jwt({ alg: "ES256" }));
    const [head = "", body = ""] = String(token).split(".");

    expect(JSON.parse(atob(head))).toEqual({ typ: "JWT", alg: "ES256" });
    expect(JSON.parse(atob(body))).toEqual({ sub: "1" });
  });
});

test("a time zone and a locale are real ones, because every formatter throws for another text", () => {
  const Clinic = z.object({
    id: z.string(),
    timeZone: z.string(),
    default_timezone: z.string(),
    locale: z.string(),
  });

  const { make } = new Faux({ read: zod(), from: { Clinic } }).scene();

  expect(make(Clinic)).toEqual({
    id: "clinic-1",
    timeZone: "Europe/Berlin",
    default_timezone: "Europe/Berlin",
    locale: "en",
  });
});

test("a rule for two languages or two time zones is met, and all of them are real", () => {
  const Trip = z
    .object({
      id: z.string(),
      sourceLocale: z.string(),
      targetLocale: z.string(),
      fromTimezone: z.string(),
      toTimezone: z.string(),
    })
    .refine(({ sourceLocale, targetLocale }) => sourceLocale !== targetLocale)
    .refine(({ fromTimezone, toTimezone }) => fromTimezone !== toTimezone);

  const faux = new Faux({ read: zod(), from: { Trip } });

  for (let seed = 0; seed < 50; seed += 1) {
    const trip = faux.scene({ seed }).make(Trip);
    const locales = [trip.sourceLocale, trip.targetLocale];

    expect(Intl.getCanonicalLocales(locales)).toEqual(locales);

    for (const timeZone of [trip.fromTimezone, trip.toTimezone]) {
      expect(() => new Intl.DateTimeFormat("en", { timeZone })).not.toThrow();
    }
  }
});
