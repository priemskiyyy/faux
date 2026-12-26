import type { SchemaAST } from "effect";
import type { EffectSchema } from "src/types/internal/EffectSchema";

/** A place in a schema. The tree says what a value is, and the schema object, where there is one, whose it is: the tree of Effect knows nothing of a brand. */
export type Node = {
  /** What the program holds, and not how it is written down. */
  ast: SchemaAST.AST;
  schema: EffectSchema | null;
};
