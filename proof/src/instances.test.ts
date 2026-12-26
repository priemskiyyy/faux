import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { HashSet, Option, Schema } from "effect";
import { describe, expect, test } from "vitest";

class Person extends Schema.Class<Person>("Person")({
  id: Schema.String,
  name: Schema.String,
}) {}

class Admin extends Person.extend<Admin>("Admin")({ level: Schema.Int }) {}

const Page = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  by: Person,
});

test("an instance may hold more than its fields", () => {
  class Account extends Schema.Class<Account>("Account")({
    id: Schema.String,
    name: Schema.String,
  }) {
    listeners: string[] = [];
  }

  const Bank = Schema.Struct({
    id: Schema.String,
    note: Schema.String,
    account: Account,
  });

  const { make } = new Faux({
    read: effect(),
    from: { Account, Bank },
  }).scene();

  const bank = make(Bank);
  const later = make(Bank, bank, { note: "Later" });
  const renamed = make(Account, bank.account, { name: "Ada" });

  expect(later).toEqual({ ...bank, note: "Later" });
  expect(renamed).toBeInstanceOf(Account);
  expect({ ...renamed }).toEqual({ ...bank.account, name: "Ada" });
});

test("an instance of a subclass is that very one, and is still known as itself", () => {
  const { make, made } = new Faux({
    read: effect(),
    from: { Person, Admin, Page },
    about: [about(Admin, { fields: { level: ({ name }) => name.length } })],
  }).scene();

  const grace = new Admin({ id: "grace", name: "Grace", level: 1 });
  const ada = make(Admin, { name: "Ada" });

  expect(make(Page, { by: grace }).by).toBe(grace);
  expect(make(Page, { by: ada }).by).toBe(ada);

  const later = make(Admin, ada, { name: "Adelaide" });

  expect(later).toEqual(new Admin({ ...ada, name: "Adelaide", level: 8 }));
  expect(made(Admin)).toEqual([later]);
});

test("one with all its fields becomes an instance, wherever it stands", () => {
  const Club = Schema.Struct({
    id: Schema.String,
    list: Schema.optionalKey(Schema.Array(Person)),
    chief: Schema.optionalKey(Schema.Option(Person)),
    members: Schema.optionalKey(Schema.ReadonlySet(Person)),
    guests: Schema.optionalKey(Schema.HashSet(Person)),
    seats: Schema.optionalKey(Schema.ReadonlyMap(Schema.String, Person)),
    byName: Schema.optionalKey(Schema.Record(Schema.String, Person)),
  });

  const { make } = new Faux({ read: effect(), from: { Person, Club } }).scene();
  const ada = { id: "ada", name: "Ada" };

  const club = make(Club, {
    list: [ada],
    chief: Option.some(ada),
    members: new Set([ada]),
    guests: HashSet.make(ada),
    seats: new Map([["first", ada]]),
    byName: { ada },
  });

  const all = [
    ...(club.list ?? []),
    ...Option.toArray(club.chief ?? Option.none()),
    ...(club.members ?? []),
    ...(club.guests ?? []),
    ...(club.seats?.values() ?? []),
    ...Object.values(club.byName ?? {}),
  ];

  expect(all).toEqual(Array.from({ length: 6 }, () => new Person(ada)));
});

test("a later version has the very instances that the earlier one had", () => {
  class Door extends Schema.Class<Door>("Door")({ name: Schema.String }) {
    #isOpen = false;

    open() {
      this.#isOpen = true;

      return this;
    }

    get isOpen() {
      return this.#isOpen;
    }
  }

  const House = Schema.Struct({
    id: Schema.String,
    note: Schema.String,
    front: Door,
    back: Schema.Option(Door),
  });

  const { make } = new Faux({ read: effect(), from: { House } }).scene();
  const front = new Door({ name: "front" }).open();
  const back = new Door({ name: "back" }).open();
  const house = make(House, { front, back: Option.some(back) });
  const later = make(House, house, { note: "Later" });

  expect(later.front).toBe(front);
  expect(later.front.isOpen).toBe(true);
  expect(Option.getOrThrow(later.back)).toBe(back);

  const other = make(House, later, { front: { name: "side" } });

  expect(other.front).toEqual(new Door({ name: "side" }));
});

test("a field that is worked out is shown an instance, with all that the class can do", () => {
  class Author extends Schema.Class<Author>("Author")({
    id: Schema.String,
    name: Schema.String,
    label: Schema.String,
  }) {
    get initial() {
      return this.name.slice(0, 1);
    }

    greet() {
      return `Hello ${this.name}`;
    }
  }

  const { make } = new Faux({
    read: effect(),
    from: { Author },
    about: [
      about(Author, {
        fields: { label: (author) => `${author.initial}: ${author.greet()}` },
      }),
    ],
  }).scene();

  expect(make(Author, { name: "Ada" }).label).toBe("A: Hello Ada");
});

describe("a class that refuses something", () => {
  const Age = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 150 }));

  class Guest extends Schema.Class<Guest>("Guest")({
    id: Schema.String,
    age: Age,
  }) {}

  class Stay extends Schema.Class<Stay>("Stay")(
    Schema.Struct({
      id: Schema.String,
      from: Schema.Int,
      to: Schema.Int,
    }).check(
      Schema.makeFilter(({ from, to }) => from < to || "from is after to"),
    ),
  ) {}

  const Home = Schema.Struct({ id: Schema.String, guest: Guest });
  const Street = Schema.Struct({ homes: Schema.Array(Home) });

  const { make } = new Faux({
    read: effect(),
    from: { Guest, Stay, Home, Street },
  }).scene();

  test("says which field is wrong", () => {
    expect(() => make(Guest, { age: 200 })).toThrow('at ["age"]');
  });

  test("also inside of something else", () => {
    expect(() => make(Home, { guest: { age: 200 } })).toThrow(
      'at ["guest"]["age"]',
    );

    expect(() => make(Street, { homes: [{ guest: { age: 200 } }] })).toThrow(
      'at ["homes"][0]["guest"]["age"]',
    );
  });

  test("says what its own rule says", () => {
    expect(() => make(Stay, { from: 2, to: 1 })).toThrow("from is after to");
  });
});
