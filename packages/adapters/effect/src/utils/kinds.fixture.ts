import { Schema } from "effect";

const Letter = Schema.Literals(["A", "B", "C"]);
const Named = Schema.Struct({ a: Schema.String });

class Point extends Schema.Class<Point>("Point")({
  x: Schema.Number,
  name: Schema.String,
}) {}

class Closed extends Schema.TaggedClass<Closed>()("Closed", {
  at: Schema.DateFromString,
}) {}

class Opened extends Schema.Opaque<Opened>()(Named) {}

/** Every kind of schema that Effect has and that people use in the data of an app. */
export const kinds = {
  text: Schema.String,
  nonEmpty: Schema.NonEmptyString,
  char: Schema.Char,
  trimmed: Schema.Trimmed,
  trim: Schema.Trim,
  uuid: Schema.String.check(Schema.isUUID()),
  uuid7: Schema.String.check(Schema.isUUID(7)),
  ulid: Schema.String.check(Schema.isULID()),
  pattern: Schema.String.check(Schema.isPattern(/^[A-Z]{3}-\d{4}$/)),
  starts: Schema.String.check(Schema.isStartingWith("cus_")),
  ends: Schema.String.check(Schema.isEndingWith(".png")),
  includes: Schema.String.check(Schema.isIncluding("@@")),
  lower: Schema.String.check(Schema.isLowercased()),
  upper: Schema.String.check(Schema.isUppercased()),
  long: Schema.String.check(Schema.isMinLength(500)),
  two: Schema.String.check(Schema.isBetweenLength(2, 2)),
  base64: Schema.String.check(Schema.isBase64()),
  template: Schema.TemplateLiteral(["a-", Schema.Number]),
  number: Schema.Number,
  finite: Schema.Finite,
  int: Schema.Int,
  int32: Schema.Number.check(Schema.isInt32()),
  natural: Schema.Natural,
  port: Schema.Port,
  negative: Schema.Number.check(Schema.isLessThan(-5)),
  inner: Schema.Number.check(Schema.isGreaterThan(0), Schema.isLessThan(1)),
  steps: Schema.Int.check(
    Schema.isMultipleOf(5),
    Schema.isBetween({ minimum: 1, maximum: 23 }),
  ),
  bigint: Schema.BigInt,
  bigger: Schema.BigInt.check(
    Schema.isBetweenBigInt({ minimum: 100n, maximum: 105n }),
  ),
  boolean: Schema.Boolean,
  symbol: Schema.Symbol,
  uniqueSymbol: Schema.UniqueSymbol(Symbol.for("faux")),
  nothing: Schema.Null,
  undefined: Schema.Undefined,
  void: Schema.Void,
  unknown: Schema.Unknown,
  any: Schema.Any,
  object: Schema.ObjectKeyword,
  json: Schema.Json,
  literal: Schema.Literal("X"),
  literals: Letter,
  enum: Schema.Enum({ Low: 0, High: "high" }),
  union: Schema.Union([Schema.String, Schema.Number]),
  tagged: Schema.TaggedUnion({
    Paid: { by: Schema.String },
    Open: { until: Schema.DateFromString },
  }),
  nullable: Schema.NullOr(Letter),
  undefinedOr: Schema.UndefinedOr(Letter),
  nullish: Schema.NullishOr(Letter),
  optional: Schema.optional(Letter),
  optionalKey: Schema.optionalKey(Letter),
  brand: Schema.String.pipe(Schema.brand("Token")),
  lazy: Schema.suspend(() => Schema.String),
  array: Schema.Array(Schema.String),
  mutable: Schema.mutable(Schema.Array(Schema.String)),
  exactly: Schema.Array(Schema.String).check(
    Schema.isMinLength(4),
    Schema.isMaxLength(4),
  ),
  atLeastOne: Schema.NonEmptyArray(Schema.String),
  unique: Schema.Array(Letter).check(Schema.isUnique(), Schema.isMinLength(2)),
  tuple: Schema.Tuple([Schema.String, Schema.Number]),
  empty: Schema.Tuple([]),
  tail: Schema.Tuple([Schema.String, Schema.optionalKey(Schema.Number)]),
  rest: Schema.TupleWithRest(Schema.Tuple([Schema.String]), [Schema.Number]),
  restInside: Schema.TupleWithRest(Schema.Tuple([Schema.String]), [
    Schema.Number,
    Schema.Boolean,
  ]),
  struct: Named,
  structWithRest: Schema.StructWithRest(Named, [
    Schema.Record(Schema.String, Schema.String),
  ]),
  record: Schema.Record(Schema.String, Schema.Number),
  recordOfSome: Schema.Record(Letter, Schema.Number),
  recordWithRule: Schema.Record(Schema.String, Schema.Number).check(
    Schema.isMinProperties(1),
  ),
  set: Schema.ReadonlySet(Schema.String),
  fullSet: Schema.ReadonlySet(Letter).check(Schema.isMinSize(1)),
  map: Schema.ReadonlyMap(Schema.String, Schema.Number),
  chunk: Schema.Chunk(Schema.String),
  hashSet: Schema.HashSet(Schema.String),
  option: Schema.Option(Schema.String),
  redacted: Schema.Redacted(Schema.String),
  date: Schema.Date,
  dateFromText: Schema.DateFromString,
  late: Schema.Date.check(
    Schema.isGreaterThanDate(new Date("2030-01-01T00:00:00Z")),
  ),
  moment: Schema.DateTimeUtcFromString,
  zoned: Schema.DateTimeZoned,
  duration: Schema.Duration,
  decimal: Schema.BigDecimal,
  url: Schema.URL,
  bytes: Schema.Uint8Array,
  regExp: Schema.RegExp,
  fromText: Schema.NumberFromString,
  fromJson: Schema.fromJsonString(Named),
  toType: Schema.toType(Schema.Struct({ at: Schema.DateFromString })),
  toEncoded: Schema.toEncoded(Schema.Struct({ at: Schema.DateFromString })),
  refined: Schema.String.check(Schema.makeFilter((text) => text.length > 3)),
  sorted: Schema.Struct({ from: Schema.Date, to: Schema.Date }).check(
    Schema.makeFilter(({ from, to }) => from <= to),
  ),
  class: Point,
  taggedClass: Closed,
  opaque: Opened,
};

/** These a Faux cannot make. Each needs a value from you, and the docs say so. */
export const unknownKinds = {
  "`Schema.Never`": Schema.Never,
  "`Schema.instanceOf()` of your own class": Schema.instanceOf(
    class Money {
      amount = 5;
    },
  ),
  "a pattern with a look behind, a back reference or `\\p{…}`":
    Schema.String.check(Schema.isPattern(/^(\p{Lu})x\1$/u)),
  "a rule that hardly any value passes": Schema.String.check(
    Schema.makeFilter((text) => text === "open sesame"),
  ),
};
