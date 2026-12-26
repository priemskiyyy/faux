import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { HashSet, Option, Schema } from "effect";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = 40;

describe("Zod: what is inside belongs to somebody", () => {
  const BookId = z.string().brand("BookId");

  type BookId = z.output<typeof BookId>;

  const ShelfId = z.string().brand("ShelfId");
  const Book = z.object({ id: BookId, title: z.string() });

  const Shelf = z.object({
    id: ShelfId,
    bookIds: z.set(BookId),
    favorites: z.set(Book),
    places: z.map(BookId, z.int().min(1)),
    notes: z.record(BookId, z.string()),
  });

  const from = { BookId, ShelfId, Book, Shelf };
  const faux = new Faux({ read: zod(), from });

  test("each id in a set, in a map and in a record is of a book that is there", () => {
    const sizes = { ids: 0, places: 0, notes: 0 };

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { bookIds, places, notes } = make(Shelf);
      const books = made(Book).map(({ id }) => id);

      expect(books).toEqual(expect.arrayContaining([...bookIds]));
      expect(books).toEqual(expect.arrayContaining([...places.keys()]));
      expect(books).toEqual(expect.arrayContaining(Object.keys(notes)));

      sizes.ids += bookIds.size;
      sizes.places += places.size;
      sizes.notes += Object.keys(notes).length;
    }

    expect(Math.min(...Object.values(sizes))).toBeGreaterThan(SEEDS / 2);
  });

  test("a book in a set is a book that is there", () => {
    let count = 0;

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });

      for (const book of make(Shelf).favorites) {
        expect(made(Book)).toContainEqual(book);

        count += 1;
      }
    }

    expect(count).toBeGreaterThan(SEEDS / 2);
  });

  test("a set that is given by hand is that very set", () => {
    const { make, made } = faux.scene();
    const bookIds = new Set([make(Book, { title: "Emma" }).id]);
    const shelf = make(Shelf, { bookIds });

    expect(shelf.bookIds).toBe(bookIds);
    expect(made(Shelf)[0]).toBe(shelf);
  });

  test("a later version keeps its sets, and a function is shown real ones", () => {
    const { make } = faux.scene();
    const shelf = make(Shelf);

    const later = make(Shelf, shelf, ({ bookIds }) => ({
      places: new Map([...bookIds].map((id) => [id, bookIds.size])),
    }));

    expect(later.bookIds).toEqual(shelf.bookIds);

    expect([...later.places]).toEqual(
      [...shelf.bookIds].map((id) => [id, shelf.bookIds.size]),
    );
  });

  test("a set that somebody changed is given as it is now", () => {
    const { make } = faux.scene();
    const shelf = make(Shelf, { bookIds: new Set<BookId>() });
    const book = make(Book);

    shelf.bookIds.add(book.id);

    expect(make(Shelf, shelf, { notes: {} }).bookIds).toEqual(
      new Set([book.id]),
    );
  });

  test("a rule over the whole sees the real thing", () => {
    const Full = Shelf.refine(
      ({ bookIds, places }) =>
        bookIds.size > 1 && [...bookIds].every((id) => !places.has(id)),
    );

    const { make } = new Faux({
      read: zod(),
      from: { BookId, ShelfId, Book, Full },
    }).scene();

    expect(Full.safeParse(make(Full)).success).toBe(true);
  });

  test("`about` is shown a real one, and may give one", () => {
    const { make } = new Faux({
      read: zod(),
      from,
      about: [
        about(Shelf, {
          fields: {
            places: ({ bookIds }) =>
              new Map([...bookIds].map((id, at) => [id, at + 1])),
          },
        }),
      ],
    }).scene();

    const { bookIds, places } = make(Shelf);

    expect([...places.keys()]).toEqual([...bookIds]);
  });

  test("as many as have to be there, and each of them once", () => {
    const Color = z.enum(["RED", "GREEN", "BLUE", "PINK", "GRAY", "GOLD"]);
    const All = z.object({ colors: z.set(Color).min(6) });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({ read: zod(), seed }).scene();

      expect(make(All).colors.size).toBe(6);
    }
  });

  test("a key is the id of what stands there, also where nobody has exported the id", () => {
    const Library = z.object({
      id: z.string(),
      byId: z.record(BookId, Book),
      sorted: z.map(BookId, Book),
    });

    let count = 0;

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: zod(),
        from: { Book, Library },
        seed,
      }).scene();

      const { byId, sorted } = make(Library);
      const pairs = [...Object.entries(byId), ...sorted];

      expect(pairs.map(([id]) => id)).toEqual(pairs.map(([, { id }]) => id));

      count += pairs.length;
    }

    expect(count).toBeGreaterThan(SEEDS);
  });

  test("one that comes from another scene brings its sets along", () => {
    const Author = z.object({
      id: z.string(),
      prizes: z.record(z.string(), z.set(z.string()).min(1)),
    });

    const Poem = z.object({ id: z.string(), author: Author });
    const poems = new Faux({ read: zod(), from: { Author, Poem } });
    const poem = poems.scene().make(Poem);
    const other = poems.scene();

    expect(other.make(Poem, structuredClone(poem))).toEqual(poem);
    expect(other.made(Author)).toEqual([poem.author]);
  });

  test("the names of a record may be numbers", () => {
    const Seats = z.record(z.int().max(9), z.string());
    const Hall = z.object({ id: z.string(), name: z.string(), seats: Seats });

    // The oldest Zod refuses every number there.
    const { data: seats = {} } = Seats.safeParse({ 7: "Ada" });
    const { make } = new Faux({ read: zod(), from: { Hall } }).scene();
    const hall = make(Hall, { seats });

    expect(hall.seats).toEqual(seats);
    expect(make(Hall, hall, { name: "Large" }).seats).toEqual(seats);
  });

  test("a set inside of a record is a set in every version of it", () => {
    const Tags = z.record(z.string(), z.set(z.enum(["NEW", "OLD"])).min(1));
    const Note = z.object({ id: z.string(), text: z.string(), tags: Tags });
    const Page = z.object({ id: z.string(), notes: z.array(Note).min(1) });

    const { make, made } = new Faux({
      read: zod(),
      from: { Note, Page },
    }).scene();

    const page = make(Page);
    const [first] = made(Note);

    make(Note, first ?? {}, { text: "Later" });

    const [note] = make(Page, page).notes;

    expect(note?.text).toBe("Later");
    expect(note?.tags).toEqual(first?.tags);
  });

  test("the smallest has none, and the largest has more", () => {
    const { make } = faux.scene();

    expect(make.smallest(Shelf).bookIds).toEqual(new Set());
    expect(make.largest(Shelf).bookIds.size).toBeGreaterThan(1);
  });
});

describe("Effect: what is inside belongs to somebody", () => {
  const AuthorId = Schema.String.pipe(Schema.brand("AuthorId"));
  const PoemId = Schema.String.pipe(Schema.brand("PoemId"));

  class Author extends Schema.Class<Author>("Author")({
    id: AuthorId,
    name: Schema.String,
    born: Schema.Date,
  }) {
    get initial() {
      return this.name.slice(0, 1);
    }
  }

  const Poem = Schema.Struct({
    id: PoemId,
    author: Author,
    editorId: Schema.Option(AuthorId),
    translator: Schema.Option(Author),
    fans: Schema.HashSet(AuthorId),
    prices: Schema.ReadonlyMap(AuthorId, Schema.Number),
  });

  const from = { AuthorId, PoemId, Author, Poem };
  const faux = new Faux({ read: effect(), from });

  test("a class is a row like any other, and whoever is shown is that one", () => {
    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { author, translator } = make(Poem);

      for (const one of [author, ...Option.toArray(translator)]) {
        expect(one).toBeInstanceOf(Author);
        expect(made(Author)).toContainEqual(one);
      }
    }
  });

  test("each id in an option, in a set and in a map is of somebody who is there", () => {
    let count = 0;

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { editorId, fans, prices } = make(Poem);
      const ids = [...Option.toArray(editorId), ...fans, ...prices.keys()];
      const authors = made(Author).map(({ id }) => id);

      expect(authors).toEqual(expect.arrayContaining(ids));

      count += ids.length;
    }

    expect(count).toBeGreaterThan(SEEDS);
  });

  test("a key is the id of what stands there, also where nobody has exported the id", () => {
    const Club = Schema.Struct({
      id: Schema.String,
      byId: Schema.Record(AuthorId, Author),
      sorted: Schema.ReadonlyMap(AuthorId, Author),
    });

    let count = 0;

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: effect(),
        from: { Author, Club },
        seed,
      }).scene();

      const { byId, sorted } = make(Club);
      const pairs = [...Object.values(byId), ...sorted.values()];
      const ids = [...Object.keys(byId), ...sorted.keys()];

      expect(ids).toEqual(pairs.map(({ id }) => id));

      count += ids.length;
    }

    expect(count).toBeGreaterThan(SEEDS);
  });

  test("a set holds nothing only once, so an earlier version is known again", () => {
    const Guess = Schema.Struct({
      id: Schema.String,
      text: Schema.String,
      tries: Schema.ReadonlySet(Schema.Option(Schema.Literal("A"))),
    });

    const Game = Schema.Struct({ id: Schema.String, guess: Guess });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({
        read: effect(),
        from: { Guess, Game },
        seed,
      }).scene();

      const game = make(Game);
      const guess = make(Guess, game.guess, { text: "Again" });

      expect(make(Game, game).guess).toEqual(guess);
    }
  });

  test("an option can be said by hand, also an empty one", () => {
    const { make, made } = faux.scene();
    const { id } = make(Author);
    const one = make(Poem, { editorId: Option.some(id) });
    const none = make(Poem, one, { editorId: Option.none() });

    expect(one.editorId).toEqual(Option.some(id));
    expect(none.editorId).toEqual(Option.none());
    expect(made(Poem)).toEqual([none]);
  });

  test("whoever says something else of an instance gets one of the same class", () => {
    const { make } = faux.scene();
    const emily = new Author({ ...make(Author), name: "Emily" });
    const { author } = make(Poem, { author: emily }, { author: { name: "E" } });

    expect(author).toBeInstanceOf(Author);
    expect(author.name).toBe("E");
  });

  test("a rule over a class still gives an instance of it", () => {
    class Trip extends Schema.Class<Trip>("Trip")({
      from: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9 })),
      to: Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9 })),
      title: Schema.String,
    }) {}

    const Forth = Trip.check(Schema.makeFilter(({ from, to }) => from < to));

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({ read: effect(), seed }).scene();

      expect(make(Forth)).toBeInstanceOf(Trip);
    }
  });

  test("single fields of a class can be said by hand", () => {
    const { make, made } = faux.scene();
    const { author } = make(Poem, { author: { name: "Emily" } });

    expect(author).toBeInstanceOf(Author);
    expect(author.initial).toBe("E");
    expect(made(Author)).toContainEqual(author);
  });

  test("an instance that is given by hand is that very one", () => {
    const { make } = faux.scene();
    const emily = make(Author, { name: "Emily" });
    const fans = HashSet.make(emily.id);
    const poem = make(Poem, { author: emily, fans });

    expect(poem.author).toBe(emily);
    expect(poem.fans).toBe(fans);
  });

  test("two classes with the same fields stay apart", () => {
    class Cat extends Schema.Class<Cat>("Cat")({ name: Schema.String }) {}
    class Dog extends Schema.Class<Dog>("Dog")({ name: Schema.String }) {}

    const Pet = Schema.Union([Cat, Dog]).check(
      Schema.makeFilter(({ name }) => name !== ""),
    );

    const Home = Schema.Struct({ pet: Pet });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = new Faux({ read: effect(), seed }).scene();
      const pet = new Dog({ name: "Rex" });
      const home = make(Home, { pet });

      expect(home.pet).toBeInstanceOf(Dog);
      expect(make(Home, home).pet).toBeInstanceOf(Dog);

      const other = make(Home, { pet }, { pet: { name: "Max" } });

      expect(other.pet).toBeInstanceOf(Dog);
      expect(other.pet.name).toBe("Max");
    }

    const Basket = Schema.Struct({ cat: Cat });
    const { make } = new Faux({ read: effect() }).scene();

    expect(() => make(Basket, { cat: new Dog({ name: "Rex" }) })).toThrow(
      "cat",
    );
  });
});
