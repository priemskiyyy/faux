import type { Schema as AnySchema } from "@priemskiyyy/faux";
import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { HashMap, HashSet, Option, Schema } from "effect";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = 40;

const UserId = z.string().brand("UserId");

const User = z.object({
  id: UserId,
  isOn: z.boolean(),
  name: z.string(),
  visits: z.int().max(3),
});

const Team = z.object({
  id: z.string(),
  users: z.record(UserId, User),
  sorted: z.map(UserId, User),
});

const teams = new Faux({ read: zod(), from: { UserId, User, Team } });
const ada = User.parse({ id: "ada", isOn: false, name: "Ada", visits: 2 });

const getId = ({ id }: { id: string }) => id;

describe("a function changes what it is shown once", () => {
  const change = (user: z.output<typeof User>) => ({
    ...user,
    isOn: !user.isOn,
    name: `${user.name}!`,
    visits: user.visits + 1,
  });

  const changed = { ...ada, isOn: true, name: "Ada!", visits: 3 };

  test("in a record and in a map", () => {
    const { make, made } = teams.scene();

    const team = make(Team, {
      users: { [ada.id]: ada },
      sorted: new Map([[ada.id, ada]]),
    });

    const later = make(Team, team, ({ users, sorted }) => ({
      users: Object.fromEntries(
        Object.entries(users).map(([id, user]) => [id, change(user)]),
      ),
      sorted: new Map([...sorted].map(([id, user]) => [id, change(user)])),
    }));

    expect(later.users).toEqual({ ada: changed });
    expect(later.sorted).toEqual(new Map([[ada.id, changed]]));
    expect(made(User)).toEqual([changed]);
  });

  test("also where the same one is there twice, and only one of them is changed", () => {
    const Pair = z.object({ id: z.string(), left: User, right: User });

    const { make } = new Faux({
      read: zod(),
      from: { UserId, User, Pair },
    }).scene();

    const pair = make(Pair, { left: ada, right: ada });

    const later = make(Pair, pair, ({ right }) => ({ right: change(right) }));

    expect(later).toEqual({ ...pair, left: changed, right: changed });
  });

  test("and is shown how it is in the end", () => {
    const Buyer = z.object({
      id: z.string().brand("BuyerId"),
      kind: z.enum(["PERSON", "COMPANY"]),
      name: z.string(),
    });

    const Company = Buyer.extend({ kind: z.literal("COMPANY") });

    const Sale = z.object({
      id: z.string(),
      label: z.string(),
      buyer: Buyer,
      invoice: z.object({ buyer: Company }),
    });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: zod(),
        from: { BuyerId: Buyer.shape.id, Buyer, Sale },
        seed,
      }).scene();

      const ada = { id: Buyer.shape.id.parse("ada") };

      const { label, buyer, invoice } = make(
        Sale,
        { buyer: ada, invoice: { buyer: ada } },
        (sale) => ({ label: `${sale.buyer.kind} ${sale.buyer.name}` }),
      );

      expect(buyer.kind).toBe("COMPANY");
      expect(label).toBe(`${buyer.kind} ${buyer.name}`);
      expect(invoice.buyer).toEqual(buyer);
    }
  });

  test("and whoever shows it shows what the function said", () => {
    const Poet = z.object({
      id: z.string().brand("PoetId"),
      get best() {
        return Poem;
      },
      name: z.string(),
      label: z.string(),
    });

    const Poem = z.object({
      id: z.string().brand("PoemId"),
      get by() {
        return Poet.pick({ id: true, name: true, label: true });
      },
    });

    const { make } = new Faux({
      read: zod(),
      from: { PoetId: Poet.shape.id, PoemId: Poem.shape.id, Poet, Poem },
      about: [
        about(Poet, { fields: { label: ({ name }) => name.toUpperCase() } }),
      ],
    }).scene();

    const { best, ...poet } = make(Poet, { name: "Emily" }, ({ name }) => ({
      name: `${name}!`,
    }));

    expect(poet).toEqual({ id: "poet-1", name: "Emily!", label: "EMILY!" });
    expect(best.by).toEqual(poet);
  });

  test("for each one of many", () => {
    const { make } = teams.scene();
    let calls = 0;

    const all = make.many(Team, 5, { users: { [ada.id]: ada } }, () => {
      calls += 1;

      return { sorted: new Map() };
    });

    expect(all.map(({ users }) => users)).toEqual(
      Array.from({ length: 5 }, () => ({ ada })),
    );

    expect(calls).toBe(5);
  });
});

describe("somebody who holds their own kind ends somewhere", () => {
  const NodeId = z.string().brand("NodeId");

  test("in a record and in a map", () => {
    const Folder = z.object({
      id: NodeId,
      get folders() {
        return z.record(NodeId, Folder);
      },
    });

    const Shelf = z.object({
      id: NodeId,
      get shelves() {
        return z.map(NodeId, Shelf);
      },
    });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: zod(),
        from: { NodeId, Folder },
        seed,
      }).scene();

      const { make: put } = new Faux({
        read: zod(),
        from: { NodeId, Shelf },
        seed,
      }).scene();

      expect(make(Folder).folders).toEqual({});
      expect(put(Shelf).shelves).toEqual(new Map());
    }
  });

  test("in an option, and nobody is their own boss", () => {
    const PersonId = Schema.String.pipe(Schema.brand("PersonId"));

    const Person = Schema.Struct({
      id: PersonId,
      bossId: Schema.Option(PersonId),
      seats: Schema.ReadonlyMap(PersonId, Schema.Number),
    });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: effect(),
        from: { PersonId, Person },
        seed,
      }).scene();

      const { bossId, seats } = make(Person);

      expect(bossId).toEqual(Option.none());
      expect(seats).toEqual(new Map());
    }
  });

  test("a set that needs two of its own kind has them", () => {
    const Friend = z.object({ id: NodeId, friends: z.set(NodeId).min(2) });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: zod(),
        from: { NodeId, Friend },
        seed,
      }).scene();

      expect(make(Friend).friends.size).toBe(2);
    }
  });
});

describe("a key is the id of what stands there", () => {
  test("also where only a field of it is said", () => {
    const { make, made } = teams.scene();
    const user = make(User, { name: "Ada", isOn: false });

    const { users } = make(Team, {
      users: { [user.id]: { isOn: true } },
      sorted: new Map(),
    });

    const changed = { ...user, isOn: true };

    expect(users).toEqual({ [user.id]: changed });
    expect(made(User)).toEqual([changed]);
  });

  test("also where the id does not say whose it is", () => {
    const Key = z.string().brand("Key");
    const Guest = z.object({ id: Key, name: z.string() });

    const Party = z.object({
      id: z.string(),
      byId: z.record(Key, Guest),
      // With these, nobody can say what such a key is.
      codes: z.set(Key),
    });

    let count = 0;

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = new Faux({
        read: zod(),
        from: { Guest, Party },
        seed,
      }).scene();

      const { byId } = make(Party);

      expect(Object.keys(byId)).toEqual(
        Object.values(byId).map(({ id }) => id),
      );
      expect(made(Guest)).toEqual(Object.values(byId));

      count += Object.keys(byId).length;
    }

    expect(count).toBeGreaterThan(SEEDS);
  });

  test("also of somebody new", () => {
    const { make, made } = teams.scene();
    const id = UserId.parse("grace");

    const { users } = make(Team, {
      users: { [id]: { name: "Grace" } },
      sorted: new Map(),
    });

    expect(users).toHaveProperty("grace.id", "grace");
    expect(users).toHaveProperty("grace.name", "Grace");
    expect(made(User)).toEqual(Object.values(users));
  });
});

describe("a key goes by who stands there", () => {
  test("so it is somebody who can be shown there", () => {
    const Id = z.string();
    const Guest = z.object({ id: Id, table: z.int().optional() });
    const Seated = z.object({ id: Id, table: z.int() });
    const Party = z.object({ id: z.string(), guests: z.map(Id, Seated) });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: zod(),
        from: { Guest, Party },
        seed,
      }).scene();

      const { guests } = make.largest(Party);

      expect(guests.size).toBeGreaterThan(1);
      expect([...guests.keys()]).toEqual([...guests.values()].map(getId));
    }
  });

  test("also where nobody knows whose id it is", () => {
    const Id = z.string();
    const Seat = z.object({ id: Id, row: z.int() });
    const Guest = z.object({ id: Id, name: z.string() });

    const Hall = z.object({
      id: z.string(),
      byId: z.record(Id, Seat),
      guests: z.map(Id, Guest),
    });

    for (const from of [{ Hall }, { Guest, Hall }]) {
      const { make } = new Faux({ read: zod(), from }).scene();
      const { byId } = make.largest(Hall);

      const said = make(Hall, { byId: { left: { row: 3 } } });

      expect(said.byId).toEqual({ left: { id: "left", row: 3 } });
      expect(Object.keys(byId).length).toBeGreaterThan(1);
      expect(Object.keys(byId)).toEqual(Object.values(byId).map(getId));
    }
  });
});

test("an id is another one in each place, also where all is as long or as short as it can be", () => {
  const Line = z.object({ id: z.string(), text: z.string() });
  const Bill = z.object({ id: z.string(), lines: z.array(Line).min(3) });
  const { make } = new Faux({ read: zod(), from: { Bill } }).scene();

  for (const { lines } of [
    make(Bill),
    make.largest(Bill),
    make.smallest(Bill),
  ]) {
    expect(new Set(lines.map(getId)).size).toBe(lines.length);
  }

  expect(make.largest(Bill).lines[0]?.text.length).toBeGreaterThan(100);
  expect(make.smallest(Bill).lines[0]?.text).toBe("");
});

test("a key where nobody stands is the id of somebody, too", () => {
  const Id = z.string();
  const Person = z.object({ id: Id, name: z.string() });
  const Shown = Person.pick({ id: true }).nullable();
  const Team = z.object({ id: z.string(), persons: z.map(Id, Shown) });
  let empty = 0;

  for (let seed = 0; seed < SEEDS; seed += 1) {
    const { make, made } = new Faux({
      read: zod(),
      from: { Person, Team },
      seed,
    }).scene();

    const { persons } = make(Team);

    expect([...persons.keys()]).toEqual(made(Person).map(getId));
    empty += [...persons.values()].filter((one) => one === null).length;
  }

  expect(empty).toBeGreaterThan(0);
});

test("and where everybody can only know themselves, there is no key", () => {
  const Id = z.string();

  const Person = z.object({
    id: Id,
    persons: z.map(Id, z.object({ id: Id }).nullable()),
  });

  for (let seed = 0; seed < SEEDS; seed += 1) {
    const { make, made } = new Faux({
      read: zod(),
      from: { Person },
      seed,
    }).scene();

    const people = [make(Person), make.largest(Person)];

    expect(made(Person)).toEqual(people);
    expect(people.map(({ persons }) => persons.size)).toEqual([0, 0]);
  }
});

describe("each one in a set is another one", () => {
  test("but nobody comes to a shared one only to be one more", () => {
    const Book = z.object({ id: z.string().brand("BookId") });

    const Shelf = z.object({
      id: z.string(),
      ids: z.set(Book.shape.id),
      books: z.set(Book),
      byId: z.record(Book.shape.id, Book),
    });

    const Pair = z.object({ id: z.string(), both: z.set(Book).min(2) });
    const read = zod();
    const from = { BookId: Book.shape.id, Book, Shelf, Pair };

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made, share } = new Faux({ read, from, seed }).scene();
      const book = share(Book);
      const { ids, books, byId } = make(Shelf);

      expect([...ids]).toEqual([book.id]);
      expect([...books]).toEqual([book]);
      expect(byId).toEqual({ [book.id]: book });
      expect(made(Book)).toEqual([book]);
      expect(make(Pair).both).toEqual(new Set(made(Book)));
      expect(made(Book)).toHaveLength(2);
    }
  });

  test("where there is no place for a number", () => {
    const Letters = z.string().regex(/^[a-z]+$/);
    const Post = z.object({ id: z.string(), tags: z.set(Letters).min(5) });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({ read: zod(), seed }).scene();

      expect(make(Post).tags.size).toBeGreaterThanOrEqual(5);
    }
  });

  test("and only where there is nothing else, one is there twice", () => {
    const Side = z.object({ isLeft: z.boolean() });
    const Road = z.object({ sides: z.set(Side).min(2) });
    const Star = z.object({ sides: z.set(Side).min(5) });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({ read: zod(), seed }).scene();
      const [left, right] = make(Road).sides;

      expect(left).not.toEqual(right);
      expect(make(Star).sides.size).toBe(5);
    }
  });

  test("where all or nearly all of them are needed", () => {
    const Draw = z.object({
      any: z.set(z.int()).min(100),
      few: z.set(z.int().min(1).max(20)).min(20),
      states: z.set(z.enum(["OPEN", "PAID", "SENT", "LOST"])).min(4),
    });

    for (let seed = 0; seed < 10; seed += 1) {
      const { make } = new Faux({ read: zod(), seed }).scene();
      const { any, few, states } = make(Draw);

      expect(any.size).toBeGreaterThanOrEqual(100);
      expect(few.size).toBe(20);
      expect(states.size).toBe(4);
    }
  });

  test("and nobody is made for a key that is there already", () => {
    const Wheel = z.object({ id: z.string(), size: z.int() });
    const Side = z.enum(["LEFT", "RIGHT"]);
    const Bike = z.object({ id: z.string(), wheels: z.map(Side, Wheel) });

    const { make, made } = new Faux({
      read: zod(),
      from: { Wheel, Bike },
    }).scene();

    const { wheels } = make.largest(Bike);

    expect([...wheels.keys()].sort()).toEqual(["LEFT", "RIGHT"]);
    expect(made(Wheel)).toEqual([...wheels.values()]);
  });

  test("so the largest has as many as a list", () => {
    const Post = z.object({
      list: z.array(z.string()),
      tags: z.set(z.string()),
      sizes: z.record(z.string(), z.int()),
      points: z.map(z.int(), z.string()),
      colors: z.set(z.enum(["RED", "BLUE"])),
      sides: z.map(z.boolean(), z.string()),
    });

    const { make } = new Faux({ read: zod() }).scene();
    const { list, tags, sizes, points, ...few } = make.largest(Post);

    expect(tags.size).toBe(list.length);
    expect(Object.keys(sizes)).toHaveLength(list.length);
    expect(points.size).toBe(list.length);
    expect(few.colors.size).toBe(2);
    expect(few.sides.size).toBe(2);
  });
});

test("whoever is changed in place is changed everywhere, also with a set in it", () => {
  const Tag = z.object({
    id: z.string().brand("TagId"),
    name: z.string(),
    words: z.set(z.string()),
  });

  const Note = z.object({ id: z.string(), tag: Tag });

  const { make, made, share } = new Faux({
    read: zod(),
    from: { Tag, Note },
  }).scene();

  const tag = share(Tag, { words: new Set(["old", "older", "oldest"]) });

  tag.words.delete("old");
  tag.words.delete("older");

  expect(make(Note).tag.words).toEqual(new Set(["oldest"]));

  tag.name = "Changed";
  tag.words = new Set(["new"]);
  tag.words.add("newer");

  expect(made(Tag)).toEqual([tag]);
  expect(make(Note).tag).toEqual(tag);
  expect(make(Tag, tag, { name: "Later" }).words).toEqual(tag.words);
});

test("also where the set was not there before", () => {
  const Tag = z.object({
    id: z.string().brand("TagId"),
    name: z.string(),
    words: z.set(z.string()).optional(),
  });

  const Note = z.object({ id: z.string(), tag: Tag });

  const { make, made, share } = new Faux({
    read: zod(),
    from: { Tag, Note },
  }).scene();

  const tag = share(Tag, { words: undefined });

  tag.words = new Set(["new"]);

  expect(made(Tag)).toEqual([tag]);
  expect(make(Note).tag).toEqual(tag);

  delete tag.words;

  expect(make(Note).tag).toStrictEqual(tag);
});

test("a copy that has lost what Effect needs is refused with a reason", () => {
  const Post = Schema.Struct({
    id: Schema.String,
    tags: Schema.HashSet(Schema.String),
  });

  const Prices = Schema.Struct({
    id: Schema.String,
    prices: Schema.HashMap(Schema.String, Schema.Number),
  });

  const { make } = new Faux({ read: effect(), from: { Post, Prices } }).scene();
  const post = make(Post, { tags: HashSet.make("a") });
  const prices = make(Prices, { prices: HashMap.make(["a", 1]) });

  expect(() => make(Post, structuredClone(post))).toThrow(
    /post\.tags is .+ no "hash set"/,
  );

  expect(() => make(Prices, structuredClone(prices))).toThrow(
    /prices\.prices is .+ no "hash map"/,
  );
});

test("a wrong value in an option is refused, and does not become an empty one", () => {
  const Post = Schema.Struct({
    id: Schema.String,
    by: Schema.Option(Schema.Int),
  });

  const { make } = new Faux({ read: effect(), from: { Post } }).scene();

  expect(() => make(Post, { by: Option.some(0.5) })).toThrow('["by"]');
  expect(() => make(Post, { by: { value: 1 } })).toThrow("Expected Option");
});

test("a chunk is a list, so the same one may be there again", () => {
  const Author = Schema.Struct({ id: Schema.String, name: Schema.String });
  const Post = Schema.Struct({ id: Schema.String, by: Schema.Chunk(Author) });
  const sizes = new Set<number>();

  for (let seed = 0; seed < SEEDS; seed += 1) {
    const { make, share } = new Faux({
      read: effect(),
      from: { Author, Post },
      seed,
    }).scene();

    const author = share(Author);
    const by = [...make(Post).by];

    expect(by).toEqual(by.map(() => author));
    sizes.add(by.length);
  }

  expect(Math.max(...sizes)).toBeGreaterThan(1);
});

test("a list is no set and no record", () => {
  // So that a list compiles here.
  const Post: AnySchema<{ tags: unknown; sizes: unknown }> = z.object({
    id: z.string(),
    tags: z.set(z.string()),
    sizes: z.record(z.string(), z.int()),
  });

  const { make } = new Faux({ read: zod(), from: { Post } }).scene();

  expect(() => make(Post, { tags: ["a"] })).toThrow('post.tags is ["a"]');
  expect(() => make(Post, { sizes: ["a"] })).toThrow('post.sizes is ["a"]');
});

test("what a record says is not there stays away", () => {
  const Form = z.object({
    id: z.string(),
    errors: z.record(z.string(), z.string().optional()),
  });

  const { make } = new Faux({ read: zod(), from: { Form } }).scene();
  const form = make(Form, { errors: { name: undefined, email: "Taken" } });

  expect(form.errors).toStrictEqual({ name: undefined, email: "Taken" });
});
