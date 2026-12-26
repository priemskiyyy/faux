import type { Shape } from "@priemskiyyy/faux";
import { Arbitrary, Effect, Exit, Schema, SchemaAST } from "effect";
import type { Candidates } from "src/types/internal/Candidates";
import type { EffectSchema } from "src/types/internal/EffectSchema";
import type { Node } from "src/types/internal/Node";
import { addRule } from "src/utils/internal/addRule";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { createBigints } from "src/utils/internal/createBigints";
import { createClass } from "src/utils/internal/createClass";
import { createDates } from "src/utils/internal/createDates";
import { createNumbers } from "src/utils/internal/createNumbers";
import { createPairs } from "src/utils/internal/createPairs";
import { createText } from "src/utils/internal/createText";
import { createThings } from "src/utils/internal/createThings";
import type { Holder } from "src/types/internal/Holder";
import { findHolder } from "src/utils/internal/findHolder";
import { findSchema } from "src/utils/internal/findSchema";
import { isMoment } from "src/utils/internal/isMoment";
import { isObject } from "src/utils/internal/isObject";
import { listAround } from "src/utils/internal/listAround";
import { Keys } from "src/utils/internal/Keys";
import { NONE } from "src/utils/internal/NONE";
import { readLimits } from "src/utils/internal/readLimits";
import { RECORD } from "src/utils/internal/RECORD";
import { unwrap } from "src/utils/internal/unwrap";

type ObjectShape = Extract<Shape, { is: "object" }>;

type Tree<Tag extends SchemaAST.AST["_tag"]> = Extract<
  SchemaAST.AST,
  { _tag: Tag }
>;

const NOTHING: Shape = { key: {}, is: "union", of: [] };

const toLiteral = (value: unknown): Shape => ({
  key: value,
  is: "literal",
  value,
});

const isOptional = ({ context }: SchemaAST.AST) => context?.isOptional === true;

/** Reads a schema of Effect once, and gives the same shape for it from then on. */
export class ShapeReader {
  #keys = new Keys();
  #shapes = new WeakMap<object, Shape>();

  read(schema: EffectSchema) {
    return this.#read({ ast: SchemaAST.toType(schema.ast), schema });
  }

  #read(node: Node) {
    const own = node.schema ?? node.ast;
    const known = this.#shapes.get(own);

    if (known !== undefined) {
      return known;
    }

    const shape = this.#withRules(node, this.#readNow(node));

    this.#shapes.set(own, shape);

    return shape;
  }

  /** A union has no place for its own rules, so each of its members has them. */
  #withRules({ ast }: Node, shape: Shape) {
    if (shape.is !== "union" || ast.checks === undefined) {
      return shape;
    }

    return addRule(shape, Schema.is(Schema.make(ast)));
  }

  #readPart(ast: SchemaAST.AST, value: unknown) {
    return this.#read({ ast, schema: findSchema(value, ast) });
  }

  #readNow(node: Node): Shape {
    const { ast } = node;

    if (ast._tag === "Objects") {
      return this.#readObject(node, ast);
    }

    if (ast._tag === "Arrays") {
      return this.#readList(node, ast);
    }

    if (ast._tag === "Union") {
      return this.#readUnion(node, ast);
    }

    if (ast._tag === "Suspend") {
      const read = () => this.#read({ ast: ast.thunk(), schema: null });

      // It may hold itself, so it is read when somebody asks.
      return {
        key: ast,
        is: "union",
        get of() {
          return [read()];
        },
      };
    }

    if (ast._tag === "Literal") {
      return toLiteral(ast.literal);
    }

    if (ast._tag === "UniqueSymbol") {
      return toLiteral(ast.symbol);
    }

    if (ast._tag === "Null") {
      return toLiteral(null);
    }

    if (ast._tag === "Undefined" || ast._tag === "Void") {
      return toLiteral(undefined);
    }

    if (ast._tag === "Enum") {
      const of = ast.enums.map(([, value]) => toLiteral(value));

      return { key: ast, is: "union", of };
    }

    if (ast._tag === "Never") {
      return { key: ast, is: "union", of: [] };
    }

    if (ast._tag === "Declaration") {
      return this.#readDeclaration(node, ast);
    }

    return this.#readValue(node, ast);
  }

  #toRule(ast: SchemaAST.AST) {
    if (ast.checks === undefined) {
      return null;
    }

    return Schema.is(Schema.make(ast));
  }

  /** What the schema objects around a part call it: the fields, the members, the value of a list. */
  #findInside(node: Node, name: string): unknown {
    for (const schema of unwrap(node)) {
      const inside = isObject(schema) ? schema[name] : undefined;

      if (inside !== undefined) {
        return inside;
      }
    }

    return undefined;
  }

  /** A class with a rule of its own does not have its fields any more, but what they are made from does. */
  #findFields(node: Node, ast: Tree<"Objects">) {
    const from = isObject(node.schema) ? node.schema["from"] : undefined;

    return (
      this.#findInside(node, "fields") ??
      this.#findInside({ ast, schema: findSchema(from, ast) }, "fields")
    );
  }

  /** A class has the same fields as a plain object, and a tree of its own around them. */
  #readObject(
    node: Node,
    ast: Tree<"Objects">,
    whole: Partial<Pick<ObjectShape, "fits" | "wrap">> = {},
  ): Shape {
    const { propertySignatures, indexSignatures } = ast;

    if (propertySignatures.length === 0 && indexSignatures.length > 0) {
      return this.#readRecord(node, ast);
    }

    const fields = this.#findFields(node, ast);
    const value = this.#findInside(node, "value");

    const readFields = () =>
      propertySignatures.map(({ name, type }) => ({
        name: String(name),
        isOptional: isOptional(type),
        shape: this.#readPart(
          type,
          isObject(fields) ? fields[String(name)] : value,
        ),
      }));

    const readRest = (): Shape => ({
      key: indexSignatures,
      is: "union",
      of: indexSignatures.map(({ type }) => this.#readPart(type, value)),
    });

    let known: ReturnType<typeof readFields> | null = null;

    return {
      key: this.#keys.getRowKey(node),
      is: "object",
      // It may hold itself, so its fields are read when somebody asks.
      get fields() {
        known = known ?? readFields();

        return known;
      },
      ...(indexSignatures.length === 0 ? {} : { rest: readRest }),
      fits: whole.fits ?? this.#toRule(ast),
      ...(whole.wrap === undefined ? {} : { wrap: whole.wrap }),
    };
  }

  #readRecord(node: Node, ast: Tree<"Objects">): Shape {
    const { least, most } = readLimits(ast);

    const of = ast.indexSignatures.map(({ parameter, type }) =>
      createPairs(
        this.#readPart(parameter, this.#findInside(node, "key")),
        this.#readPart(type, this.#findInside(node, "value")),
      ),
    );

    return {
      key: ast,
      is: "list",
      of: { key: of, is: "union", of },
      least,
      most,
      fits: this.#toRule(ast),
      wrap: RECORD,
    };
  }

  #readList(node: Node, ast: Tree<"Arrays">): Shape {
    const { elements, rest } = ast;
    const [every, ...after] = rest;

    // Nobody says it often, and Effect itself can make one.
    if (after.length > 0) {
      return this.#toValue(node, "other", { readable: () => [] });
    }

    const { least, most } = readLimits(ast);
    const value = this.#findInside(node, "value");
    const parts = this.#findInside(node, "elements");
    const others = this.#findInside(node, "rest");

    const each = elements.map((one, at) =>
      this.#readPart(one, Array.isArray(parts) ? parts[at] : value),
    );

    const required = elements.filter((one) => !isOptional(one)).length;

    return {
      key: ast,
      is: "list",
      of:
        every === undefined
          ? { key: ast, is: "union", of: [] }
          : this.#readPart(every, Array.isArray(others) ? others[0] : value),
      ...(each.length === 0 ? {} : { each }),
      least: Math.max(least, required),
      most: every === undefined ? each.length : most,
      fits: this.#toRule(ast),
    };
  }

  #readUnion(node: Node, ast: Tree<"Union">): Shape {
    const parts = this.#listMembers(node);

    return {
      key: node.schema ?? ast,
      is: "union",
      of: ast.types.map((one, at) => this.#readPart(one, parts[at] ?? null)),
    };
  }

  /** The schemas of a union, wherever this kind of union keeps them. */
  #listMembers(node: Node): unknown[] {
    const members: unknown = this.#findInside(node, "members");

    if (Array.isArray(members)) {
      return members;
    }

    const cases = this.#findInside(node, "cases");

    if (isObject(cases)) {
      return Object.values(cases);
    }

    return [];
  }

  /** Dates, moments, classes, options, sets: things that are made by a function and not written down. */
  #readDeclaration(node: Node, ast: Tree<"Declaration">): Shape {
    const [fields] = ast.typeParameters;
    const name = ast.annotations?.["identifier"];

    if (typeof name === "string" && fields?._tag === "Objects") {
      return this.#readObject(node, fields, {
        // Whatever could not be made is none of them.
        fits: Schema.is(Schema.make(ast)),
        wrap: createClass({ name, ast, schema: node.schema }),
      });
    }

    const holder = findHolder(ast);

    if (holder !== null) {
      return this.#readHolder(node, ast, holder);
    }

    const fits = Schema.is(Schema.make(ast));
    const { make, ...dates } = createDates(readLimits(ast), fits);

    return this.#toValue(node, "other", {
      ...dates,
      ...(isMoment(ast) ? { make } : {}),
      near: listAround,
      readable: (hint) => [...dates.readable(hint), ...createThings(hint)],
    });
  }

  #readHolder(
    node: Node,
    ast: Tree<"Declaration">,
    { holds, wrap }: Holder,
  ): Shape {
    const names =
      ast.typeParameters.length === 2 ? ["key", "value"] : ["value"];

    const [first = NOTHING, second = NOTHING] = ast.typeParameters.map(
      (one, at) => this.#readPart(one, this.#findInside(node, names[at] ?? "")),
    );

    const one: Shape = {
      key: {},
      is: "list",
      of: first,
      least: 1,
      most: 1,
      fits: null,
      wrap,
    };

    if (holds === "one") {
      return one;
    }

    if (holds === "maybe") {
      const none = { ...one, key: {}, of: NOTHING, least: 0, most: 0 };

      return { key: ast, is: "union", of: [{ ...none, wrap: NONE }, one] };
    }

    if (holds === "pairs" || holds === "many") {
      const { least, most } = readLimits(ast);

      return {
        key: ast,
        is: "list",
        of: holds === "pairs" ? createPairs(first, second) : first,
        least,
        most,
        fits: this.#toRule(ast),
        wrap,
      };
    }

    return assertUnreachable(holds);
  }

  #readValue(
    node: Node,
    ast: Tree<
      | "String"
      | "Number"
      | "Boolean"
      | "BigInt"
      | "Symbol"
      | "TemplateLiteral"
      | "ObjectKeyword"
      | "Unknown"
      | "Any"
    >,
  ): Shape {
    const limits = readLimits(ast);

    if (ast._tag === "String" || ast._tag === "TemplateLiteral") {
      return this.#toValue(
        node,
        "string",
        createText(limits, Schema.is(Schema.make(ast))),
        limits.format,
      );
    }

    if (ast._tag === "Number") {
      return this.#toValue(node, "number", createNumbers(limits));
    }

    if (ast._tag === "BigInt") {
      return this.#toValue(node, "bigint", createBigints(limits));
    }

    if (ast._tag === "Boolean") {
      return this.#toValue(node, "boolean", {
        readable: ({ number }) => [number(0, 1) === 1, true, false],
        smallest: () => [false],
        largest: () => [true],
      });
    }

    if (ast._tag === "Symbol") {
      return this.#toValue(node, "symbol", {
        readable: ({ name, index }) => [Symbol.for(`${name} ${index}`)],
      });
    }

    if (ast._tag === "ObjectKeyword") {
      return this.#toValue(node, "other", { readable: () => [{}, []] });
    }

    if (ast._tag === "Unknown" || ast._tag === "Any") {
      return this.#toValue(node, "unknown", {
        readable: ({ name, index }) => [`${name} ${index}`, index, {}, null],
      });
    }

    return assertUnreachable(ast);
  }

  #toValue(
    node: Node,
    type: string,
    { readable, smallest, largest, make, near }: Candidates,
    format: string | null = null,
  ): Shape {
    const schema = Schema.make<Schema.Top>(node.ast);
    const fits = Schema.is(schema);

    return {
      key: this.#keys.getValueKey(node),
      is: "value",
      type,
      format,
      brand: this.#keys.findBrand(node),
      fits,
      readable,
      ...(near === undefined ? {} : { near }),
      // Effect can make any value, but nobody wants to read it.
      make: (seed) => {
        const known = make?.(seed);

        if (known !== undefined) {
          return known;
        }

        // It throws for a class of the user, which it knows nothing about.
        const sample = Effect.suspend(() =>
          Arbitrary.sampleEffect(Arbitrary.schema(schema), { count: 1, seed }),
        );

        const exit = Effect.runSyncExit(sample);

        if (Exit.isSuccess(exit)) {
          return exit.value[0];
        }

        return undefined;
      },
      smallest: smallest ?? (() => []),
      largest: largest ?? (() => []),
    };
  }
}
