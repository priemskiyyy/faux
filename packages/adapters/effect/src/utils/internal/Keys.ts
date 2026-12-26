import { Schema } from "effect";
import type { SchemaAST } from "effect";
import type { EffectSchema } from "src/types/internal/EffectSchema";
import type { Node } from "src/types/internal/Node";
import { isObject } from "src/utils/internal/isObject";
import { unwrap } from "src/utils/internal/unwrap";

const findBrand = (schema: EffectSchema) => {
  if (!isObject(schema) || schema["schema"] === undefined) {
    return null;
  }

  const { identifier } = schema;

  if (typeof identifier !== "string") {
    return null;
  }

  return identifier;
};

/** The last rule of a schema stays the same object when somebody describes it. */
const findRule = ({ checks }: SchemaAST.AST): object | null => {
  const last = checks?.at(-1);

  if (last === undefined) {
    return null;
  }

  if (last._tag === "Filter") {
    return last.run;
  }

  return last.checks;
};

/** What every user of Effect has: `Schema.String` or `Schema.NonEmptyString` is nobody's id. */
const BUILT_IN = new Set<unknown>(
  Object.values(Schema).flatMap((one) => {
    if (!Schema.isSchema(one)) {
      return [];
    }

    return [one, one.ast, findRule(one.ast)];
  }),
);

/** Finds what stays the same of a schema wherever it is used, also where it is optional or has a description. */
export class Keys {
  /** Rows by their fields, and then by the rule over them. */
  #rows = new WeakMap<object, Map<object | null, object>>();

  findBrand(node: Node) {
    for (const schema of unwrap(node)) {
      const brand = findBrand(schema);

      if (brand !== null) {
        return brand;
      }
    }

    return null;
  }

  /** For a single value. A brand is a name, so it is the key. */
  getValueKey(node: Node): unknown {
    const brand = this.findBrand(node);

    if (brand !== null) {
      return brand;
    }

    const rule = findRule(node.ast);

    if (rule !== null && !BUILT_IN.has(rule)) {
      return rule;
    }

    const own = unwrap(node).at(-1);

    if (rule !== null || own === undefined || BUILT_IN.has(own)) {
      return Symbol("nobody's");
    }

    return own;
  }

  /** For an object. Effect makes a new tree for a description and for what a program holds, but the list of fields is one of those that were seen before. */
  getRowKey({ ast, schema }: Node): unknown {
    const lists = [...(schema === null ? [] : unwrap({ ast, schema })), { ast }]
      .map((one) => one.ast)
      .flatMap((one) => {
        // A class has a tree of its own for its fields.
        const [inside = one] =
          one._tag === "Declaration" ? one.typeParameters : [one];

        if (inside._tag === "Objects") {
          return [inside.propertySignatures];
        }

        return [];
      });

    const rule = findRule(ast);

    const key = lists
      .map((list) => this.#rows.get(list)?.get(rule))
      .find((one) => one !== undefined);

    const found = key ?? lists[0] ?? ast;
    const own = key === undefined && rule !== null ? {} : found;

    for (const list of lists) {
      const rules = this.#rows.get(list) ?? new Map<object | null, object>();

      this.#rows.set(list, rules.set(rule, own));
    }

    return own;
  }
}
