import type { Shape } from "@priemskiyyy/faux";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import type { ZodSchema } from "src/types/internal/ZodSchema";
import { addRule } from "src/utils/internal/addRule";
import { ask } from "src/utils/internal/ask";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { Changes } from "src/utils/internal/Changes";
import { createBigints } from "src/utils/internal/createBigints";
import { createDates } from "src/utils/internal/createDates";
import { createNumbers } from "src/utils/internal/createNumbers";
import { createPairs } from "src/utils/internal/createPairs";
import { createRecord } from "src/utils/internal/createRecord";
import { createRule } from "src/utils/internal/createRule";
import { createTemplate } from "src/utils/internal/createTemplate";
import { createText } from "src/utils/internal/createText";
import { createThings } from "src/utils/internal/createThings";
import { findKey } from "src/utils/internal/findKey";
import { Intersections } from "src/utils/internal/Intersections";
import { IS_ONE_WAY } from "src/utils/internal/IS_ONE_WAY";
import { isCoerced } from "src/utils/internal/isCoerced";
import { isNothing } from "src/utils/internal/isNothing";
import { isOfType } from "src/utils/internal/isOfType";
import { isOptional } from "src/utils/internal/isOptional";
import { isZodSchema } from "src/utils/internal/isZodSchema";
import { joinSchemas } from "src/utils/internal/joinSchemas";
import { listEnds } from "src/utils/internal/listEnds";
import { listSamples } from "src/utils/internal/listSamples";
import { MAP } from "src/utils/internal/MAP";
import { readLazy } from "src/utils/internal/readLazy";
import { readLimits } from "src/utils/internal/readLimits";
import { SET } from "src/utils/internal/SET";
import { toKnown } from "src/utils/internal/toKnown";
import { withRule } from "src/utils/internal/withRule";
import type { $ZodType } from "zod/v4/core";

type Kind<Type extends string> = Extract<
  ZodSchema["_zod"]["def"],
  { type: Type }
>;

const toLiteral = (value: unknown): Shape => ({
  key: value,
  is: "literal",
  value,
});

const findLiterals = (shape: Shape): unknown[] | null => {
  if (shape.is === "literal") {
    return [shape.value];
  }

  if (shape.is !== "union") {
    return null;
  }

  const all = shape.of.map(findLiterals);

  if (all.includes(null)) {
    return null;
  }

  return all.flatMap((some) => some ?? []);
};

const joinShapes = (reader: ShapeReader, left: unknown, right: unknown) => {
  if (!isZodSchema(left) || !isZodSchema(right)) {
    return null;
  }

  const schema = joinSchemas(left, right);

  if (schema === null) {
    return null;
  }

  return reader.read(schema);
};

/** Reads a schema of Zod once, and gives the same shape for it from then on. */
export class ShapeReader {
  /** Where a value cannot go in again, or not as it came out. */
  changes = new Changes(
    ({ _zod: { def } }) => def.type === "pipe" || IS_ONE_WAY[def.type],
  );
  #shapes = new WeakMap<ZodSchema, Shape>();
  #intersections = new Intersections({
    join: (left, right) => joinShapes(this, left.key, right.key),
    clash: () => ({ key: Symbol("nothing"), is: "union", of: [] }),
    pick: (fields) => fields,
    pickRest: (rest) => rest,
  });
  /** What comes out of the right side of a pipe, and went through the left one. Where the two are of another kind, the right one turned one into the other. */
  #pipes = new Intersections({
    join: (left, right) => joinShapes(this, left.key, right.key),
    clash: (left) => left,
    // What the right side does not know is taken away, unless it is open.
    pick: (fields, { rest }) => {
      if (rest === undefined) {
        return [];
      }

      return fields.map((field) => ({
        ...field,
        shape: this.#intersections.intersect(field.shape, rest()),
      }));
    },
    // Whatever was not said to one of the two sides did not get through it.
    pickRest: () => undefined,
  });

  read(schema: $ZodType) {
    const key = findKey(toKnown(schema));
    const known = this.#shapes.get(key);

    if (known !== undefined) {
      return known;
    }

    const shape = this.#withRules(key, this.#readNow(key));

    this.#shapes.set(key, shape);

    return shape;
  }

  /** Zod answers for the whole of a schema, and with it for its rules. Where it gives out something else than it takes, only the rules can be asked. */
  #withRules(schema: ZodSchema, shape: Shape) {
    const { checks = [] } = schema._zod.def;

    if (checks.length === 0) {
      return shape;
    }

    if (this.changes.isChanged(schema)) {
      return addRule(shape, createRule(schema));
    }

    // What was read from this very schema knows its rules. A union and what stands around another schema do not.
    if (shape.is !== "union" && shape.key === schema) {
      return shape;
    }

    return addRule(shape, (value) => ask(schema, value).isRight);
  }

  #readNow(schema: ZodSchema): Shape {
    const { def } = schema._zod;

    if (def.type === "object") {
      return this.#readObject(schema, def);
    }

    if (def.type === "record") {
      return this.#readRecord(schema, def);
    }

    if (def.type === "array") {
      const { least, most } = readLimits(schema);

      return {
        key: schema,
        is: "list",
        of: this.#readItem(def.element),
        least,
        most,
        fits: this.#findRule(schema),
      };
    }

    if (def.type === "tuple") {
      return this.#readTuple(schema, def);
    }

    if (def.type === "set" || def.type === "map") {
      const { least, most } = readLimits(schema);

      return {
        key: schema,
        is: "list",
        of:
          def.type === "set"
            ? this.#readItem(def.valueType)
            : createPairs(
                this.read(def.keyType),
                this.#readItem(def.valueType),
              ),
        least,
        most,
        fits: this.#findRule(schema),
        wrap: def.type === "set" ? SET : MAP,
      };
    }

    if (def.type === "union") {
      return {
        key: schema,
        is: "union",
        of: def.options.map((one) => this.read(one)),
      };
    }

    if (def.type === "template_literal") {
      return this.#readTemplate(schema, def);
    }

    if (def.type === "enum" || def.type === "literal") {
      // What an enum of TypeScript has the other way round is not among them.
      return {
        key: schema,
        is: "union",
        of: [...(schema._zod.values ?? [])].map(toLiteral),
      };
    }

    if (def.type === "nullable") {
      return {
        key: schema,
        is: "union",
        of: [this.read(def.innerType), toLiteral(null)],
      };
    }

    if (def.type === "intersection") {
      const both = this.#intersections.intersect(
        this.read(def.left),
        this.read(def.right),
      );

      if (both.is === "object" && !this.changes.isChanged(schema)) {
        return addRule(both, (value) => ask(schema, value).isRight);
      }

      return both;
    }

    if (def.type === "pipe") {
      return this.#readPipe(schema, def);
    }

    if (def.type === "lazy") {
      const read = () => this.read(readLazy(schema));

      // It may hold itself, so it is read when somebody asks.
      return {
        key: schema,
        is: "union",
        get of() {
          return [read()];
        },
      };
    }

    if (def.type === "success") {
      return { key: schema, is: "union", of: [true, false].map(toLiteral) };
    }

    if (def.type === "promise") {
      return this.#toUnknown(schema, (value) => value instanceof Promise);
    }

    // All that is left with something inside of it holds the same value: an optional one, a default, a readonly one.
    if ("innerType" in def) {
      return this.read(def.innerType);
    }

    if (def.type === "null") {
      return toLiteral(null);
    }

    if (def.type === "undefined" || def.type === "void") {
      return toLiteral(undefined);
    }

    if (def.type === "nan") {
      return toLiteral(Number.NaN);
    }

    if (def.type === "never") {
      return { key: schema, is: "union", of: [] };
    }

    return this.#readValue(schema, def.type);
  }

  #findRule(schema: ZodSchema) {
    const { checks = [] } = schema._zod.def;

    if (checks.length === 0 || this.changes.isChanged(schema)) {
      return null;
    }

    return (value: unknown) => ask(schema, value).isRight;
  }

  #readObject(schema: ZodSchema, def: Kind<"object">): Shape {
    const readFields = () =>
      Object.entries(def.shape).map(([name, inner]) => ({
        name,
        isOptional: isOptional(toKnown(inner)),
        shape: this.read(inner),
      }));

    let fields: ReturnType<typeof readFields> | null = null;
    const { catchall } = def;

    const isClosed =
      catchall === undefined || toKnown(catchall)._zod.def.type === "never";

    return {
      key: schema,
      is: "object",
      // It may hold itself, so its fields are read when somebody asks.
      get fields() {
        fields = fields ?? readFields();

        return fields;
      },
      ...(isClosed ? {} : { rest: () => this.read(catchall) }),
      fits: this.#findRule(schema),
    };
  }

  /** Known keys are fields. Free ones have to be made up, so there are as few as possible. */
  /** Where a field would be left out, an item is there and is nothing. */
  #readItem(schema: $ZodType): Shape {
    const shape = this.read(schema);

    if (!isOptional(toKnown(schema))) {
      return shape;
    }

    return { key: {}, is: "union", of: [shape, toLiteral(undefined)] };
  }

  #readRecord(schema: ZodSchema, def: Kind<"record">): Shape {
    const keys = this.read(def.keyType);
    const literals = findLiterals(keys);

    if (literals === null) {
      const isNumber = keys.is === "value" && keys.type === "number";

      return {
        key: schema,
        is: "list",
        of: createPairs(keys, this.#readItem(def.valueType)),
        least: 0,
        most: null,
        fits: this.#findRule(schema),
        wrap: createRecord(isNumber),
      };
    }

    const isAsked = "partial" in def && def.partial;
    const isPartial = isAsked || def.keyType._zod.values === undefined;

    return {
      key: schema,
      is: "object",
      fields: literals.map((name) => ({
        name: String(name),
        isOptional: isPartial || isOptional(toKnown(def.valueType)),
        shape: this.read(def.valueType),
      })),
      fits: this.#findRule(schema),
    };
  }

  #readTuple(schema: ZodSchema, def: Kind<"tuple">): Shape {
    const each = def.items.map((one) => this.read(one));
    const required = def.items.map((one) => !isOptional(toKnown(one)));

    return {
      key: schema,
      is: "list",
      of:
        def.rest === null
          ? { key: schema, is: "union", of: [] }
          : this.read(def.rest),
      each,
      least: required.lastIndexOf(true) + 1,
      most: def.rest === null ? each.length : null,
      fits: this.#findRule(schema),
    };
  }

  /** What comes out may be something else than what goes in. Nobody can go back from it, so what you give is trusted, and what is made went through the right side. */
  #readPipe(schema: ZodSchema, def: Kind<"pipe">): Shape {
    const [left, right] = [toKnown(def.in), toKnown(def.out)];
    const isPreprocess = left._zod.def.type === "transform";
    const isCodec = def.transform !== undefined;

    if (isPreprocess || isCodec) {
      return this.read(right);
    }

    const from = this.read(left);
    const to = right._zod.def.type === "transform" ? null : this.read(right);

    // Where one of them turns a text into a number, only what goes through both says what can come out.
    const isTurned = [
      this.changes.isChanged(right),
      isCoerced(to?.key),
      to?.is === "value" && this.changes.isChanged(left),
    ].includes(true);

    if (to !== null && !isTurned) {
      return this.#pipes.intersect(to, from);
    }

    if (to !== null && to.is !== "value") {
      return to;
    }

    const pass = (values: unknown[]) => {
      const outputs = values.flatMap((value) => {
        const answer = ask(right, value);

        if (answer.isRight) {
          return [answer.output];
        }

        return [];
      });

      // Most texts are no number and no date, so what they turn into goes last.
      return [
        ...outputs.filter((one) => !isNothing(one)),
        ...outputs.filter(isNothing),
      ];
    };

    const rule = createRule(schema);
    let known: Shape | null = null;

    /** The left side, but only what turns into something that the rules of the whole take. */
    const readExact = () => {
      known =
        known ??
        this.read(
          withRule(left, (value) => {
            const [output] = pass([value]);

            return !isNothing(output) && rule(output);
          }),
        );

      return known;
    };

    const passEnds = (end: "smallest" | "largest") => [
      ...pass(listEnds(from, end)).filter((one) => !isNothing(one)),
      ...(to?.[end]() ?? []),
    ];

    return {
      key: schema,
      is: "value",
      type: to?.type ?? "other",
      format: to?.format ?? null,
      brand: null,
      fits: to?.fits ?? (() => true),
      readable: (hint) => [
        ...pass(listSamples(from, hint)),
        ...(to?.readable(hint) ?? []),
      ],
      make: (seed) => {
        const exact = from.is === "value" ? readExact() : from;
        const value = exact.is === "value" ? exact.make(seed) : undefined;
        const [output] = value === undefined ? [] : pass([value]);

        return output ?? to?.make(seed);
      },
      smallest: () => passEnds("smallest"),
      largest: () => passEnds("largest"),
    };
  }

  #readValue(
    schema: ZodSchema,
    type: Exclude<
      ZodSchema["_zod"]["def"]["type"],
      | "object"
      | "record"
      | "array"
      | "tuple"
      | "set"
      | "map"
      | "union"
      | "enum"
      | "literal"
      | "template_literal"
      | "nullable"
      | "intersection"
      | "pipe"
      | "lazy"
      | "optional"
      | "default"
      | "prefault"
      | "nonoptional"
      | "readonly"
      | "catch"
      | "null"
      | "undefined"
      | "void"
      | "nan"
      | "never"
      | "success"
      | "promise"
    >,
  ): Shape {
    const limits = readLimits(schema);

    const fits = (value: unknown) => {
      if (isCoerced(schema) && !isOfType(type, value)) {
        return false;
      }

      return ask(schema, value).isRight;
    };

    if (type === "string") {
      return this.#readText(schema, limits);
    }

    if (type === "number") {
      return this.#toValue(
        schema,
        { ...createNumbers(limits, fits), fits },
        limits.format,
      );
    }

    if (type === "bigint") {
      return this.#toValue(
        schema,
        { ...createBigints(limits, fits), fits },
        limits.format,
      );
    }

    if (type === "date") {
      return this.#toValue(schema, { ...createDates(limits, fits), fits });
    }

    if (type === "boolean") {
      return this.#toValue(schema, {
        fits,
        readable: ({ number }) => [number(0, 1) === 1, true, false],
        smallest: () => [false],
        largest: () => [true],
      });
    }

    if (type === "symbol") {
      return this.#toValue(schema, {
        readable: ({ name, index }) => [Symbol.for(`${name} ${index}`)],
      });
    }

    if (type === "file") {
      return this.#toValue(schema, {
        readable: (hint) => createThings(hint, limits),
      });
    }

    if (type === "any" || type === "unknown") {
      return this.#toValue(schema, {
        readable: ({ name, index }) => [
          `${name} ${index}`,
          index,
          {},
          [],
          null,
        ],
      });
    }

    if (type === "custom") {
      return this.#readCustom(schema, limits);
    }

    // A transform alone, and a function. Only the user knows what they do.
    if (type === "function" || type === "transform") {
      return this.#toUnknown(
        schema,
        (value) => type === "transform" || typeof value === "function",
      );
    }

    return assertUnreachable(type);
  }

  #toValue(
    schema: ZodSchema,
    { readable, smallest, largest, make, fits }: Candidates,
    format: string | null = null,
  ): Shape {
    const { type } = schema._zod.def;

    return {
      key: schema,
      is: "value",
      type: type === "template_literal" ? "string" : type,
      format,
      brand: null,
      fits: fits ?? ((value) => ask(schema, value).isRight),
      readable,
      make: make ?? (() => undefined),
      smallest: smallest ?? (() => []),
      largest: largest ?? (() => []),
    };
  }

  /** Nobody can guess one, so the user has to say it. */
  #toUnknown(schema: ZodSchema, fits: (value: unknown) => boolean): Shape {
    return {
      key: schema,
      is: "value",
      type: "other",
      format: null,
      brand: null,
      fits,
      readable: () => [],
      make: () => undefined,
      smallest: () => [],
      largest: () => [],
    };
  }

  #readTemplate(schema: ZodSchema, { parts }: Kind<"template_literal">) {
    const fits = (value: unknown) => ask(schema, value).isRight;
    const { pattern } = schema._zod;
    const patterns = pattern === undefined ? [] : [pattern];
    const text = createText(readLimits(schema), patterns, fits);

    const template = createTemplate(
      parts.map((part) => {
        if (typeof part === "object" && part !== null) {
          return this.read(part);
        }

        return toLiteral(part);
      }),
    );

    return this.#toValue(schema, {
      ...template,
      fits,
      make: (seed) => template.make(seed).find(fits) ?? text.make?.(seed),
    });
  }

  #readText(schema: ZodSchema, limits: Limits) {
    const { pattern } = schema._zod;

    const fits = (value: unknown) => {
      const answer = ask(schema, value);

      // A text that `trim()` changes never comes out.
      return answer.isRight && answer.output === value;
    };

    const patterns = [...limits.patterns, ...(pattern ? [pattern] : [])];
    const sources = new Map(patterns.map((one) => [`${one}`, one]));
    const text = createText(limits, [...sources.values()], fits);

    const rewrite = (value: unknown) => {
      const answer = ask(schema, value);

      if (answer.isRight) {
        return [value, answer.output];
      }

      return [value];
    };

    const finish = (values: unknown[] = []) => {
      if (limits.isRewritten) {
        return values.flatMap(rewrite).filter(fits);
      }

      return values;
    };

    return this.#toValue(
      schema,
      {
        ...text,
        fits,
        readable: (hint) => finish(text.readable(hint)),
        smallest: () => finish(text.smallest?.()),
        largest: () => finish(text.largest?.()),
      },
      limits.format,
    );
  }

  /** `z.instanceof(Date)` and `z.custom()`. One that takes anything has a type that only the user knows. */
  #readCustom(schema: ZodSchema, limits: Limits) {
    const isAnything = ask(schema, Symbol("anything")).isRight;

    return this.#toValue(schema, {
      readable: (hint) => {
        if (isAnything) {
          return [];
        }

        return createThings(hint, limits);
      },
    });
  }
}
