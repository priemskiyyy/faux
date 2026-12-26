import { Faux } from "@priemskiyyy/faux";
import { Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const { String: Text } = Schema;
const day = (text: string) => new Date(`${text}T09:00:00.000Z`);
const midnight = (text: string) => new Date(`${text}T00:00:00.000Z`);

const Person = Schema.Struct({
  id: Text,
  name: Text,
  title: Text,
  email: Text,
  website: Text,
  avatarUrl: Text,
  profileLink: Text,
  href: Text,
  key: Text.check(Schema.isUUID()),
  slug: Text.check(Schema.isPattern(/^[a-z]+-\d+$/)),
  shout: Text.check(Schema.isUppercased()),
  whisper: Text.check(Schema.isLowercased()),
  short: Text.check(Schema.isMaxLength(4)),
  digits: Text.check(Schema.isPattern(/^\d{4}$/), Schema.isMinLength(4)),
  word: Text.check(Schema.isPattern(/^[a-z]+$/)),
  customer: Text.check(Schema.isStartingWith("cus_")),
  file: Text.check(Schema.isStartingWith("a.b/c-d")),
  contact: Text.check(Schema.isPattern(/^[^@ ]+@[^@ ]+\.[a-z]+$/)),
  page: Text.check(Schema.isPattern(/^https:\/\/\S+$/)),
  bornOn: Text.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)),
  seenAt: Text.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/)),
  essay: Text.check(Schema.isMinLength(30)),
  zone: Text.check(Schema.makeFilter((text) => text === "Europe/Berlin")),
  language: Text.check(Schema.makeFilter((text) => text === "en")),
  at: Schema.Date,
  big: Schema.BigInt,
});

test("everything says what it is, and which one", () => {
  const { make } = new Faux({ read: effect(), from: { Person } }).scene();

  expect(make.many(Person, 2)[1]).toEqual({
    id: "person-2",
    name: "person 2",
    title: "title 2",
    email: "person2@example.test",
    website: "https://example.test/2",
    avatarUrl: "https://example.test/2",
    profileLink: "https://example.test/2",
    href: "https://example.test/2",
    key: "bf545f2f-0000-4000-8000-000000000002",
    slug: "slug-2",
    shout: "SHOUT 2",
    whisper: "whisper 2",
    short: "sho2",
    digits: "0002",
    word: "word",
    customer: "cus_2",
    file: "a.b/c-d2",
    contact: "contact2@example.test",
    page: "https://example.test/page/2",
    bornOn: "2026-01-03",
    seenAt: "2026-01-03T09:00:00.000Z",
    essay: "essay 2 essay 2 essay 2 essay ",
    zone: "Europe/Berlin",
    language: "en",
    at: day("2026-01-03"),
    big: 2n,
  });
});

describe("inside of its limits, and another one for each fake", () => {
  const list = (it: Schema.Top) => {
    const Row = Schema.Struct({ id: Text, it });
    const { make } = new Faux({ read: effect(), from: { Row } }).scene();

    return make.many(Row, 4).map((row) => row.it);
  };

  const { Date: Day, BigInt: Big } = Schema;

  test("dates", () => {
    expect(
      list(
        Day.check(Schema.isGreaterThanOrEqualToDate(midnight("2030-01-01"))),
      ),
    ).toEqual([
      midnight("2030-01-02"),
      midnight("2030-01-03"),
      midnight("2030-01-04"),
      midnight("2030-01-05"),
    ]);

    expect(
      list(Day.check(Schema.isLessThanOrEqualToDate(midnight("1990-01-01")))),
    ).toEqual([
      midnight("1989-12-31"),
      midnight("1989-12-30"),
      midnight("1989-12-29"),
      midnight("1989-12-28"),
    ]);

    // Two days are all that there are, so they take turns.
    expect(
      list(
        Day.check(
          Schema.isBetweenDate({
            minimum: midnight("2030-01-01"),
            maximum: midnight("2030-01-03"),
          }),
        ),
      ),
    ).toEqual([
      midnight("2030-01-02"),
      midnight("2030-01-01"),
      midnight("2030-01-02"),
      midnight("2030-01-01"),
    ]);
  });

  test("dates, where the limit itself is out", () => {
    const least = midnight("2030-01-01").getTime();

    const Row = Schema.Struct({
      id: Text,
      late: Day.check(Schema.isGreaterThanDate(new Date(least))),
      early: Day.check(Schema.isLessThanDate(new Date(least))),
    });

    const { make } = new Faux({ read: effect(), from: { Row } }).scene();

    expect(make.smallest(Row).late.getTime()).toBe(least + 1);
    expect(make.largest(Row).early.getTime()).toBe(least - 1);
  });

  test("bigints", () => {
    expect(
      list(Big.check(Schema.isBetweenBigInt({ minimum: 100n, maximum: 101n }))),
    ).toEqual([101n, 100n, 101n, 100n]);

    expect(list(Big.check(Schema.isLessThanBigInt(0n)))).toEqual([
      -100n,
      -99n,
      -98n,
      -97n,
    ]);
  });

  test("numbers, up and down until one fits", () => {
    const Even = Schema.Int.check(
      Schema.isMultipleOf(50),
      Schema.isBetween({ minimum: 1, maximum: 60 }),
    );

    expect(list(Even)).toEqual([50, 50, 50, 50]);
  });
});

test("a time zone and a locale are real ones, because every formatter throws for another text", () => {
  const Clinic = Schema.Struct({
    id: Schema.String,
    timeZone: Schema.String,
    default_timezone: Schema.String,
    locale: Schema.String,
  });

  const { make } = new Faux({ read: effect(), from: { Clinic } }).scene();

  expect(make(Clinic)).toEqual({
    id: "clinic-1",
    timeZone: "Europe/Berlin",
    default_timezone: "Europe/Berlin",
    locale: "en",
  });
});

test("a rule for two languages or two time zones is met, and all of them are real", () => {
  const Trip = Schema.Struct({
    id: Schema.String,
    sourceLocale: Schema.String,
    targetLocale: Schema.String,
    fromTimezone: Schema.String,
    toTimezone: Schema.String,
  }).check(
    Schema.makeFilter(
      ({ sourceLocale, targetLocale }) => sourceLocale !== targetLocale,
    ),
    Schema.makeFilter(
      ({ fromTimezone, toTimezone }) => fromTimezone !== toTimezone,
    ),
  );

  const faux = new Faux({ read: effect(), from: { Trip } });

  for (let seed = 0; seed < 50; seed += 1) {
    const trip = faux.scene({ seed }).make(Trip);
    const locales = [trip.sourceLocale, trip.targetLocale];

    expect(Intl.getCanonicalLocales(locales)).toEqual(locales);

    for (const timeZone of [trip.fromTimezone, trip.toTimezone]) {
      expect(() => new Intl.DateTimeFormat("en", { timeZone })).not.toThrow();
    }
  }
});
