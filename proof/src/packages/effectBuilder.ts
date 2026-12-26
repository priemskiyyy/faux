import { effect } from "@priemskiyyy/faux-effect";
import { Schema } from "effect";
import { assertUnreachable } from "src/assertUnreachable";
import { toFields } from "src/packages/toFields";
import type { Builder } from "src/packages/types/Builder";
import type { KindPlan } from "src/packages/types/KindPlan";

const toId = (id: KindPlan["id"]) => {
  // Effect tells a plain text from an id by its brand, or by a check of its own.
  if (id === "text") {
    return Schema.String.pipe(Schema.brand("Id"));
  }

  if (id === "number") {
    return Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
  }

  if (id === "uuid") {
    return Schema.String.check(Schema.isUUID());
  }

  if (id === "pattern") {
    return Schema.String.check(Schema.isPattern(/^[a-z]{2,8}-\d+$/));
  }

  return assertUnreachable(id);
};

const optionals = new WeakMap<Schema.Top, Schema.Top>();

/** The same one for the same schema, because a part takes its fields from the whole. */
const toOptional = (schema: Schema.Top) => {
  const optional = optionals.get(schema) ?? Schema.optional(schema);

  optionals.set(schema, optional);

  return optional;
};

const Digit = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9 }));

export const effectBuilder: Builder<Schema.Top> = {
  name: "Effect",
  read: effect(),
  id: toId,
  simple: (is, least, most) => {
    if (is === "text") {
      return Schema.String.check(Schema.isBetweenLength(least, most));
    }

    if (is === "number") {
      return Schema.Number.check(
        Schema.isBetween({ minimum: least, maximum: most }),
      );
    }

    if (is === "whole") {
      return Schema.Int.check(
        Schema.isBetween({ minimum: -most, maximum: -least }),
      );
    }

    if (is === "flag") {
      return Schema.Boolean;
    }

    if (is === "choice") {
      return Schema.Literals(["A", "B", "C"]);
    }

    if (is === "email") {
      return Schema.String.check(Schema.isPattern(/^[a-z]+@[a-z]+\.de$/));
    }

    if (is === "date") {
      return Schema.Date;
    }

    if (is === "fixed") {
      return Schema.Literal("X");
    }

    if (is === "pattern") {
      return Schema.String.check(Schema.isPattern(/^[a-z]{3}-\d{2,4}$/));
    }

    if (is === "either") {
      const kind = Schema.Literals(["A", "B", "C"]);

      // The other way round, because Effect takes the first one that fits.
      return Schema.Union([
        Schema.Struct({
          kind,
          code: Schema.String,
          note: Schema.optionalKey(Schema.String),
        }),
        Schema.Struct({ kind }),
      ]);
    }

    if (is === "span") {
      return Schema.Struct({ from: Digit, to: Digit }).check(
        Schema.makeFilter(({ from, to }) => from <= to),
      );
    }

    return assertUnreachable(is);
  },
  list: (of, least, most) =>
    Schema.Array(of).check(Schema.isMinLength(least), Schema.isMaxLength(most)),
  nullable: (of) => Schema.NullOr(of),
  maybe: (of) => Schema.Option(of),
  set: (of, least, most) =>
    Schema.ReadonlySet(of).check(
      Schema.isMinSize(least),
      Schema.isMaxSize(most),
    ),
  map: (key, of) => Schema.ReadonlyMap(key, of),
  record: (of) => Schema.Record(Schema.String, of),
  pair: (a, b) => Schema.Tuple([a, b]),
  object: (fields) => Schema.Struct(toFields(fields, toOptional)),
  classOf: (name, fields) =>
    class extends Schema.Class<Record<string, unknown>>(name)(
      toFields(fields, toOptional),
    ) {},
  open: (fields) =>
    Schema.StructWithRest(Schema.Struct(toFields(fields, toOptional)), [
      Schema.Record(Schema.String, Schema.Unknown),
    ]),
  oneOf: (values) => Schema.Literals(values),
  states: (fields) =>
    Schema.Union([
      Schema.Struct({
        ...toFields(fields, toOptional),
        status: Schema.Literal("ON"),
        light: Schema.Literal("GREEN"),
      }),
      Schema.Struct({
        ...toFields(fields, toOptional),
        status: Schema.Literal("OFF"),
        light: Schema.Literal("RED"),
        why: Schema.String,
      }),
    ]),
  isRight: (schema, value) => Schema.is(Schema.toType(schema))(value),
};
