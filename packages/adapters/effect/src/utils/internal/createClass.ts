import type { EffectSchema } from "src/types/internal/EffectSchema";
import type { Wrap } from "src/types/internal/Wrap";
import { buildInstance } from "src/utils/internal/buildInstance";
import { isObject } from "src/utils/internal/isObject";
import type { SchemaAST } from "effect";
import { Schema } from "effect";

type Options = {
  name: string;
  ast: SchemaAST.Declaration;
  schema: EffectSchema | null;
};

/** An instance of a class that is a schema, too, from its fields. The class may refuse them, and then they stay as they are. */
export const createClass = ({ name, ast, schema }: Options): Wrap<"object"> => {
  const isInstance = Schema.is(Schema.make(ast));

  return {
    kind: `class ${name}`,
    close: (fields) => {
      if (typeof schema !== "function" || !("fields" in schema)) {
        return buildInstance(ast, fields) ?? fields;
      }

      try {
        const instance: unknown = Reflect.construct(schema, [fields]);

        return instance;
      } catch {
        return fields;
      }
    },
    open: (value) => {
      if (!isObject(value) || !isInstance(value)) {
        return null;
      }

      return Object.fromEntries(Object.entries(value));
    },
  };
};
