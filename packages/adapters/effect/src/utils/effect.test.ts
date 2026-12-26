import { readFileSync } from "node:fs";
import { about, Faux } from "@priemskiyyy/faux";
import { sweep, testReader } from "@priemskiyyy/faux/testing";
import { DateTime, Schema } from "effect";
import type { SchemaAST } from "effect";
import { effect } from "src/utils/effect";
import { kinds, unknownKinds } from "src/utils/kinds.fixture";
import { samples } from "src/utils/samples.fixture";
import { describe, expect, test } from "vitest";

const createScene = (from: object, seed = 1) =>
  new Faux({ read: effect(), from }).scene({ seed });

const explain = (from: object, schema: Schema.Top) =>
  new Faux({ read: effect(), from })
    .explain(schema)
    .map(({ field, to }) => [field, to]);

describe("the shared suite", () => {
  testReader({ test, read: effect(), samples });
});

/** Every kind of node that Effect knows. A new one does not compile until it stands here, and does not pass until it is in one of the two lists. */
const tags = {
  Any: true,
  Arrays: true,
  BigInt: true,
  Boolean: true,
  Declaration: true,
  Enum: true,
  Literal: true,
  Never: true,
  Null: true,
  Number: true,
  ObjectKeyword: true,
  Objects: true,
  String: true,
  Suspend: true,
  Symbol: true,
  TemplateLiteral: true,
  Undefined: true,
  Union: true,
  UniqueSymbol: true,
  Unknown: true,
  Void: true,
} satisfies Record<SchemaAST.AST["_tag"], true>;

describe("every kind", () => {
  test("that Effect has is there", () => {
    const all = Object.values({ ...kinds, ...unknownKinds }).map(
      ({ ast }) => ast._tag,
    );

    expect(
      Object.keys(tags).filter((tag) => !all.some((one) => one === tag)),
    ).toEqual([]);
  });

  sweep({
    test,
    faux: new Faux({ read: effect() }),
    from: Object.fromEntries(
      Object.entries(kinds).map(([name, it]) => [
        name,
        Schema.Struct({ id: Schema.String, it }),
      ]),
    ),
  });

  test("alone, without anything around it", () => {
    for (const [name, it] of Object.entries(kinds)) {
      const { make } = createScene({});
      const is = Schema.is(Schema.toType(it));

      const fakes: unknown[] = [make(it), make.smallest(it), make.largest(it)];

      for (const one of fakes) {
        expect(is(one), name).toBe(true);
      }
    }
  });
});

describe("what nobody can guess", () => {
  test("is what the docs say", () => {
    const page = readFileSync(
      new URL("../../../../../docs/kinds.md", import.meta.url),
      "utf8",
    );

    const [, list = ""] = page.split("\nEffect:\n");
    const [ours = ""] = list.split(/\n{2}(?!-)/);

    expect(ours.trim().split("\n")).toEqual(
      Object.keys(unknownKinds).map((kind) => `- ${kind}`),
    );
  });

  for (const [name, it] of Object.entries(unknownKinds)) {
    test(`${name} is asked for`, () => {
      const Place = Schema.Struct({ id: Schema.String, it });

      expect(() => createScene({ Place }).make(Place)).toThrow(
        "Nobody knows a value for place.it",
      );
    });
  }
});

test("a fake is what the program holds, and not its text", () => {
  const Post = Schema.Struct({
    id: Schema.String,
    written: Schema.DateTimeUtcFromString,
    price: Schema.NumberFromString,
  });

  const { make } = createScene({ Post });
  const { written, price } = make(Post);

  expect(DateTime.isUtc(written)).toBe(true);
  expect(price).toBeTypeOf("number");
});

test("limits: from the lowest to the highest", () => {
  const Lamp = Schema.Struct({
    id: Schema.String,
    stars: Schema.Int.check(Schema.isGreaterThan(0), Schema.isLessThan(6)),
    steps: kinds.steps,
    code: kinds.starts,
  });

  const { make } = createScene({ Lamp });
  const many = make.many(Lamp, 60);

  expect(new Set(many.map(({ steps }) => steps))).toEqual(
    new Set([5, 10, 15, 20]),
  );

  expect(many[0]?.code).toBe("cus_1");
  expect(make.smallest(Lamp)).toMatchObject({ stars: 1, steps: 5 });
  expect(make.largest(Lamp)).toMatchObject({ stars: 5, steps: 20 });
});

describe("a rule is met where it stands, and not by making the whole again", () => {
  const letters = Schema.Literals(["A", "B", "C", "D", "E", "F", "G", "H"]);

  // What an enum of TypeScript is when it runs.
  const Level = { Low: "low", Middle: "middle", High: "high" };

  const rules = {
    "on some literals": letters.check(
      Schema.makeFilter((letter) => letter === "G"),
    ),
    "on an enum": Schema.Enum(Level).check(
      Schema.makeFilter((level) => level === Level.High),
    ),
    "on one that may be null": Schema.NullOr(letters).check(
      Schema.makeFilter((letter) => letter === "G"),
    ),
    "on a union": Schema.Union([
      Schema.Struct({ is: Schema.Literal("A"), size: Schema.Int }),
      Schema.Struct({ is: Schema.Literal("B"), name: Schema.String }),
      Schema.Struct({ is: Schema.Literal("C"), day: Schema.Date }),
    ]).check(Schema.makeFilter((one) => one.is === "C")),
    "on a union with literals inside": Schema.Union([
      Schema.Struct({ is: letters, size: Schema.Int }),
      Schema.Struct({ is: Schema.Literal("X"), name: Schema.String }),
    ]).check(Schema.makeFilter((one) => one.is === "G")),
  };

  for (const [name, it] of Object.entries(rules)) {
    test(name, () => {
      let count = 0;

      const Next = Schema.String.pipe(Schema.brand("Next"));

      const Box = Schema.Struct({ id: Schema.String, next: Next, it }).check(
        Schema.makeFilter(() => true),
      );

      const next = about(Next, {
        value: () => {
          count += 1;

          return Next.make("next");
        },
      });

      const faux = new Faux({
        read: effect(),
        from: { Box },
        about: [next],
      });

      const isRight = Schema.is(it);

      for (let seed = 0; seed < 30; seed += 1) {
        const { make } = faux.scene({ seed });

        for (const box of [make(Box), make.smallest(Box), make.largest(Box)]) {
          expect(isRight(box.it)).toBe(true);
        }
      }

      // As often as the whole was made.
      expect(count).toBeLessThan(30 * 3 * 1.5);
    });
  }
});

describe("whose an id is", () => {
  test("two brands of one schema are two kinds of id", () => {
    const Id = Schema.String.check(Schema.isUUID());
    const UserId = Id.pipe(Schema.brand("UserId"));
    const TeamId = Id.pipe(Schema.brand("TeamId"));
    const User = Schema.Struct({ id: UserId });
    const Team = Schema.Struct({ id: TeamId });

    const Note = Schema.Struct({
      id: Schema.String,
      by: UserId,
      of: Schema.NullOr(TeamId),
      seenBy: Schema.Array(UserId),
      team: Schema.optionalKey(TeamId),
      lead: Schema.optional(UserId),
      first: Schema.NonEmptyArray(TeamId),
      pair: Schema.Tuple([UserId, TeamId]),
    });

    expect(explain({ User, Team, Note }, Note)).toEqual([
      ["by", "user"],
      ["of", "team"],
      ["seenBy[]", "user"],
      ["team", "team"],
      ["lead", "user"],
      ["first[]", "team"],
      ["pair[]", "user"],
      ["pair[]", "team"],
    ]);

    const { make, made } = createScene({ User, Team, Note });
    const note = make(Note);

    expect(made(User).map(({ id }) => id)).toContain(note.by);
    expect(made(Team).map(({ id }) => id)).toContain(note.pair[1]);
  });

  test("a rule of its own makes it an id, also without a brand", () => {
    const LampId = Schema.String.check(Schema.isPattern(/^lamp-\d+$/));
    const Lamp = Schema.Struct({ id: LampId });

    const Room = Schema.Struct({
      id: Schema.String,
      lampId: LampId,
      lamp: Schema.optionalKey(Lamp),
    });

    expect(explain({ LampId, Lamp, Room }, Room)).toEqual([
      ["lampId", "lamp"],
      ["lamp", "lamp"],
    ]);
  });

  test("a description does not change whose it is", () => {
    const UserId = Schema.String.pipe(Schema.brand("UserId"));

    const LampId = Schema.String.check(Schema.isPattern(/^lamp-\d+$/));

    const User = Schema.Struct({ id: UserId, at: Schema.DateFromString });
    const Lamp = Schema.Struct({ id: LampId });

    const Note = Schema.Struct({
      id: Schema.String,
      by: UserId.annotate({ description: "Who wrote it" }),
      lampId: LampId.annotate({ description: "What it is about" }),
      user: User.annotate({ description: "All of them" }),
      maybe: Schema.optionalKey(User),
    });

    expect(explain({ User, LampId, Lamp, Note }, Note)).toEqual([
      ["by", "user"],
      ["lampId", "lamp"],
      ["user", "user"],
      ["maybe", "user"],
    ]);
  });

  test("a plain text is nobody's", () => {
    const Tag = Schema.Struct({ id: Schema.String, title: Schema.String });

    const Note = Schema.Struct({
      id: Schema.NonEmptyString,
      title: Schema.String,
      tagId: Schema.String,
    });

    expect(explain({ Tag, Note }, Note)).toEqual([["tagId", null]]);
  });

  test("one that holds itself, with something that is written as a text", () => {
    type Folder = { id: string; at: Date; inside: Folder[] };

    type Written = { id: string; at: string; inside: Written[] };

    const Folder: Schema.Codec<Folder, Written> = Schema.Struct({
      id: Schema.String,
      at: Schema.DateFromString,
      inside: Schema.mutable(
        Schema.Array(
          Schema.suspend((): Schema.Codec<Folder, Written> => Folder),
        ),
      ),
    });

    const { make, made } = createScene({ Folder });

    make(Folder, { inside: [{}, { inside: [{}] }] });

    expect(made(Folder)).toHaveLength(4);
  });

  test("the same fields with a rule are a kind of their own", () => {
    const Stay = Schema.Struct({
      id: Schema.String,
      from: Schema.Int,
      to: Schema.Int,
    });

    const Real = Stay.check(Schema.makeFilter(({ from, to }) => from < to));

    for (const from of [
      { Stay, Real },
      { Real, Stay },
    ]) {
      const { make, made } = createScene(from);

      expect(make(Stay, { from: 2, to: 1 })).toMatchObject({ from: 2, to: 1 });
      expect(() => make(Real, { from: 2, to: 1 })).toThrow("real");
      expect(made(Real)).toHaveLength(0);
    }
  });
});

test("the identifier of a schema is its name", () => {
  const One = Schema.Struct({ id: Schema.String }).annotate({
    identifier: "Parcel",
  });

  expect(createScene({}).make(One).id).toBe("parcel-1");
});

test("a class is made by its constructor, with values to read", () => {
  class Person extends Schema.Class<Person>("Person")({
    id: Schema.String,
    name: Schema.String,
  }) {
    get greeting() {
      return `Hello ${this.name}`;
    }
  }

  const Letter = Schema.Struct({ id: Schema.String, to: Person });
  const { make } = createScene({ Person, Letter });
  const { to } = make(Letter);

  expect(to).toBeInstanceOf(Person);
  expect(to.greeting).toBe("Hello person 1");
});

test("what about says goes before every guess", () => {
  const City = Schema.String.pipe(Schema.brand("City"));
  const Place = Schema.Struct({ id: Schema.String, city: City });

  const { make } = new Faux({
    read: effect(),
    from: { Place },
    about: [about(City, { value: () => City.make("Berlin") })],
  }).scene();

  expect(make(Place).city).toBe("Berlin");
});

test("a schema of another library is not read", () => {
  expect(effect().reads({ ast: {} })).toBe(false);
  expect(() => effect().shape({})).toThrow("not a schema of Effect 4");
});
