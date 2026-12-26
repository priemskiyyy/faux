import { Schema, SchemaAST } from "effect";
import type { EffectSchema } from "src/types/internal/EffectSchema";

/** The schema object of a part, but only if it is about the same kind of value as the tree says. `Schema.toEncoded()` keeps the object it was made from, whose parts are something else. */
export const findSchema = (
  value: unknown,
  { _tag }: SchemaAST.AST,
): EffectSchema | null => {
  if (!Schema.isSchema(value)) {
    return null;
  }

  if (SchemaAST.toType(value.ast)._tag !== _tag) {
    return null;
  }

  return value;
};
