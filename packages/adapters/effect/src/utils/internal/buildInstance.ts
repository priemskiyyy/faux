import type { SchemaAST } from "effect";
import { Exit, Schema } from "effect";

/** An instance of the class that a tree is about, or `undefined`. The tree knows how to write one down and how to read it again, but not the class itself. */
export const buildInstance = (
  ast: SchemaAST.Declaration,
  fields: unknown,
): unknown => {
  const [from] = ast.typeParameters;

  if (from === undefined) {
    return undefined;
  }

  const plain = Schema.toCodecJson(Schema.make<Schema.Codec<unknown>>(from));
  const whole = Schema.toCodecJson(Schema.make<Schema.Codec<unknown>>(ast));
  const written = Schema.encodeUnknownExit(plain)(fields);

  if (!Exit.isSuccess(written)) {
    return undefined;
  }

  const instance = Schema.decodeUnknownExit(whole)(written.value);

  if (Exit.isSuccess(instance)) {
    return instance.value;
  }

  return undefined;
};
