import { Faux } from "@priemskiyyy/faux";
import { Option, Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

const { String: Text } = Schema;

const UserId = Text.pipe(Schema.brand("UserId"));

class User extends Schema.Class<User>("User")({
  id: UserId,
  name: Text,
  born: Schema.Date,
}) {}

const makeOne = <Type>(it: Schema.Codec<Type, unknown>) => {
  const Row = Schema.Struct({ id: Text, it });
  const from = { Row, User, UserId };

  return new Faux({ read: effect(), from }).scene().make(Row).it;
};

const wrapped: Record<string, () => unknown> = {
  alone: () => makeOne(User),
  "with a rule": () => makeOne(User.check(Schema.makeFilter(() => true))),
  "with a title": () => makeOne(User.annotate({ title: "Somebody" })),
  "with a brand": () => makeOne(User.pipe(Schema.brand("Admin"))),
  later: () => makeOne(Schema.suspend(() => User)),
  "as a type": () => makeOne(Schema.toType(User)),
  "in a text": () => makeOne(Schema.fromJsonString(User)),
  "in an option": () =>
    Option.getOrNull(
      makeOne(Schema.Option(User).check(Schema.makeFilter(Option.isSome))),
    ),
  "in a set": () => [...makeOne(Schema.ReadonlySet(User))][0],
  "in a map": () => [...makeOne(Schema.ReadonlyMap(Text, User)).values()][0],
};

describe("a class is one that somebody can read", () => {
  for (const [name, run] of Object.entries(wrapped)) {
    test(name, () => {
      const user = run();

      expect(user).toBeInstanceOf(User);
      expect(user).toMatchObject({ id: "user-1", name: "user 1" });
    });
  }
});

describe("as many as have to be there", () => {
  test("in a set", () => {
    const Two = Schema.ReadonlySet(Text).check(Schema.isMinSize(2));

    expect(makeOne(Two)).toEqual(new Set(["it 1001", "it 2001"]));
  });

  test("in a map", () => {
    const Two = Schema.ReadonlyMap(Text, Schema.Literal("X")).check(
      Schema.isMinSize(2),
    );

    expect(makeOne(Two)).toEqual(
      new Map([
        ["it 1001", "X"],
        ["it 2001", "X"],
      ]),
    );
  });

  test("in a record", () => {
    const Two = Schema.Record(Text, Schema.Literal("X")).check(
      Schema.isMinProperties(2),
    );

    expect(makeOne(Two)).toEqual({ "it 1001": "X", "it 2001": "X" });
  });
});
