import { z } from "zod/v4";

class Money {
  amount = 5;
}

const Letter = z.enum(["A", "B", "C"]);
const Named = z.object({ a: z.string() });
const Counted = z.object({ b: z.number() });

/** What an enum of TypeScript with numbers is when it runs. */
const Level = { 0: "Low", 1: "High", Low: 0, High: 1 };

/** Every kind of schema that Zod has and that Faux can make by itself. */
export const kinds = {
  text: z.string(),
  email: z.email(),
  uuid: z.uuid(),
  uuid7: z.uuidv7(),
  guid: z.guid(),
  url: z.url(),
  cuid: z.cuid(),
  cuid2: z.cuid2(),
  nanoid: z.nanoid(),
  ulid: z.ulid(),
  xid: z.xid(),
  ksuid: z.ksuid(),
  ipv4: z.ipv4(),
  ipv6: z.ipv6(),
  cidr4: z.cidrv4(),
  cidr6: z.cidrv6(),
  base64: z.base64(),
  base64url: z.base64url(),
  phone: z.e164(),
  jwt: z.jwt(),
  signed: z.jwt({ alg: "ES256" }),
  emoji: z.emoji(),
  moment: z.iso.datetime(),
  offset: z.iso.datetime({ offset: true }),
  local: z.iso.datetime({ local: true }),
  exact: z.iso.datetime({ precision: 3 }),
  day: z.iso.date(),
  time: z.iso.time(),
  duration: z.iso.duration(),
  code: z.string().regex(/^[A-Z]{3}-\d{4}$/),
  longCode: z
    .string()
    .regex(/^[A-Z]+$/)
    .min(12)
    .max(14),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  color: z.string().regex(/^#(?:[0-9a-f]{3}){1,2}$/i),
  prefix: z.string().startsWith("cus_"),
  suffix: z.string().endsWith(".png"),
  both: z.string().startsWith("a").endsWith("z").min(9),
  includes: z.string().includes("@@"),
  lower: z.string().lowercase(),
  upper: z.string().uppercase().min(3),
  trimmed: z.string().trim().min(1).toLowerCase(),
  shouted: z.string().toUpperCase(),
  template: z.templateLiteral(["a-", z.number()]),
  size: z.templateLiteral([z.number(), z.enum(["px", "em"])]),
  long: z.string().min(500),
  two: z.string().length(2),
  number: z.number(),
  int: z.int(),
  int32: z.int32(),
  uint32: z.uint32(),
  float32: z.float32(),
  negative: z.number().lt(-5),
  inner: z.number().gt(0).lt(1),
  steps: z.int().multipleOf(5).min(1).max(23),
  cents: z.number().multipleOf(0.01).min(0.5).max(1.5),
  twice: z.number().min(1).min(5).max(9).max(7),
  finite: z.number().positive().finite(),
  bigint: z.bigint(),
  bigger: z.bigint().min(100n),
  bigSteps: z.bigint().multipleOf(7n).positive(),
  int64: z.int64(),
  date: z.date(),
  late: z.date().min(new Date("2030-01-01T00:00:00Z")),
  early: z.date().max(new Date("1990-01-01T00:00:00Z")),
  short: z
    .date()
    .min(new Date("2030-01-01T00:00:00Z"))
    .max(new Date("2030-01-02T00:00:00Z")),
  boolean: z.boolean(),
  success: z.success(z.string()),
  symbol: z.symbol(),
  nothing: z.null(),
  undefined: z.undefined(),
  void: z.void(),
  nan: z.nan(),
  unknown: z.unknown(),
  any: z.any(),
  literal: z.literal("X"),
  literals: z.literal(["X", 5, null]),
  enum: Letter,
  native: z.enum(Level),
  less: Letter.exclude(["A"]),
  union: z.union([z.string(), z.number()]),
  nested: z.union([Letter, z.array(Letter)]),
  nullable: Letter.nullable(),
  optional: Letter.optional(),
  nullish: Letter.nullish(),
  nonoptional: Letter.optional().nonoptional(),
  default: Letter.default("B"),
  prefault: z.string().trim().prefault(" x "),
  catch: Letter.catch("B"),
  readonly: z.array(Letter).readonly(),
  brand: z.string().brand<"Token">(),
  lazy: z.lazy(() => z.string()),
  exactly: z.array(z.string()).length(4),
  tuple: z.tuple([z.string(), z.number()]),
  empty: z.tuple([]),
  rest: z.tuple([z.string()], z.number()),
  tail: z.tuple([z.string(), z.number().optional()]),
  strict: z.strictObject({ a: z.string() }),
  loose: z.looseObject({ a: z.string() }),
  catchall: z.object({ a: z.string() }).catchall(z.number()),
  merged: Named.and(Counted),
  mergedUnion: Named.and(z.union([Counted, z.object({ c: z.string() })])),
  mergedText: z.string().min(3).and(z.string().max(5)),
  record: z.record(z.string(), z.number()),
  recordOfEnum: z.record(Letter, z.number()),
  recordOfSome: z.partialRecord(Letter, z.number()),
  recordWithRule: z
    .record(z.string(), z.number())
    .refine((value) => Object.keys(value).length === 1),
  map: z.map(z.string(), z.number()),
  fullMap: z.map(z.string(), z.number()).check(z.minSize(2)),
  set: z.set(z.string()),
  fullSet: z.set(z.string()).min(3).max(4),
  setOfEnum: z.set(Letter).min(3),
  file: z.file(),
  image: z.file().mime("image/png").min(10).max(100),
  bytes: z.instanceof(Uint8Array),
  link: z.instanceof(URL),
  instance: z.instanceof(Date),
  refined: z.string().refine((text) => text.length > 3),
  different: z
    .array(Letter)
    .min(2)
    .refine((all) => new Set(all).size === all.length),
  sorted: z
    .object({ from: z.date(), to: z.date() })
    .refine(({ from, to }) => from <= to),
  transform: z.string().transform((text) => text.length),
  toDate: z.iso.datetime().transform((text) => new Date(text)),
  stringbool: z.stringbool(),
  coerced: z.coerce.number().int().min(5),
  coercedDate: z.coerce.date(),
  piped: z
    .string()
    .transform((text) => text.length)
    .pipe(z.number().min(1)),
  preprocess: z.preprocess((value) => value, z.string().min(2)),
  promiseLike: z.union([z.promise(z.string()), z.string()]),
  notNever: z.union([z.never(), z.string()]),
};

/** Those that take something else than they give, so Zod cannot check what came out. */
export const oneWayKinds = new Set([
  "transform",
  "toDate",
  "stringbool",
  "piped",
  "success",
]);

/** These a Faux cannot make. Each needs a value from you, and the docs say so. */
export const unknownKinds = {
  "`z.never()`": z.never(),
  "`z.instanceof()` of your own class": z.instanceof(Money),
  "`z.custom()` with a rule that Faux cannot guess": z.custom<Money>(
    (value) => value instanceof Money,
  ),
  "`z.custom()` without a rule": z.custom<Money>(),
  "`z.function()`": z.function(),
  "`z.promise()`": z.promise(z.string()),
  "a pattern with a look behind, a back reference or `\\p{…}`": z
    .string()
    .regex(/^(\p{Lu})x\1$/u),
  "a rule that hardly any value passes": z
    .string()
    .refine((text) => text === "open sesame"),
  "a rule or a transform that is `async`": z
    .string()
    .refine(() => Promise.resolve(true)),
};
