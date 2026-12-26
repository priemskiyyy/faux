import type { Reader } from "@priemskiyyy/faux";
import { Result, Schema, SchemaAST, SchemaIssue } from "effect";
import type { EffectSchema } from "src/types/internal/EffectSchema";
import { ASK } from "src/utils/internal/ASK";
import { ShapeReader } from "src/utils/internal/ShapeReader";
import { toReason } from "src/utils/internal/toReason";

/** Nobody reads more of a message than this. */
const LONGEST = 300;

const format = SchemaIssue.makeFormatterDefault();

const toSchema = (value: unknown): EffectSchema => {
  if (!Schema.isSchema(value)) {
    throw new TypeError("This is not a schema of Effect 4.");
  }

  return value;
};

/**
 * Reads the schemas of Effect 4. A fake is what your program holds: a moment, not its text.
 *
 * @example
 * ```ts
 * new Faux({ read: effect(), from: schemas });
 * ```
 */
export const effect = (): Reader => {
  const reader = new ShapeReader();

  return {
    reads: (value) => Schema.isSchema(value),
    name: (schema) => SchemaAST.resolveIdentifier(toSchema(schema).ast) ?? null,
    shape: (schema) => reader.read(toSchema(schema)),
    problem: (schema, value) => {
      const type = Schema.make<Schema.ConstraintDecoder<unknown>>(
        SchemaAST.toType(toSchema(schema).ast),
      );

      const result = Schema.decodeUnknownResult(type, ASK)(value);

      if (Result.isSuccess(result)) {
        return null;
      }

      return format(toReason(result.failure.issue, value)).slice(0, LONGEST);
    },
  };
};
