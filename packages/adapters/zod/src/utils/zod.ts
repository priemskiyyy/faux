import type { Reader } from "@priemskiyyy/faux";
import type { ZodSchema } from "src/types/internal/ZodSchema";
import { ask } from "src/utils/internal/ask";
import { Changes } from "src/utils/internal/Changes";
import { findProblem } from "src/utils/internal/findProblem";
import { isZodSchema } from "src/utils/internal/isZodSchema";
import { ShapeReader } from "src/utils/internal/ShapeReader";
import { toKnown } from "src/utils/internal/toKnown";
import { globalRegistry } from "zod/v4/core";

const findWords = (schema: ZodSchema, value: unknown) => {
  const answer = ask(schema, value);

  if (!answer.isRight && !answer.isBroken) {
    return answer.problem;
  }

  return null;
};

/** `z.preprocess()` gives no other kind of value, as far as anybody knows, so Zod still has the better words for a wrong one. */
const isPreprocess = ({ _zod: { def } }: ZodSchema) =>
  def.type === "pipe" && toKnown(def.in)._zod.def.type === "transform";

/**
 * Reads the schemas of Zod 4, from `zod`, `zod/v4` and `zod/mini`. A fake is what the schema gives out: defaults are there, and a transform has run.
 *
 * @example
 * ```ts
 * new Faux({ read: zod(), from: schemas });
 * ```
 */
export const zod = (): Reader => {
  const reader = new ShapeReader();

  const isOneWay = new Changes(
    (schema) => reader.changes.isChange(schema) && !isPreprocess(schema),
  );

  const read = (schema: unknown) => {
    if (!isZodSchema(schema)) {
      throw new TypeError("This is not a schema of Zod 4.");
    }

    return schema;
  };

  /** A part may be fine to ask for, although another one is changed. */
  const findPartWords = (schema: unknown, value: unknown) => {
    if (!isZodSchema(schema) || isOneWay.isChanged(schema)) {
      return null;
    }

    return findWords(schema, value);
  };

  return {
    reads: isZodSchema,
    name: (schema) => {
      const id = globalRegistry.get(toKnown(read(schema)))?.id;

      if (typeof id === "string") {
        return id;
      }

      return null;
    },
    shape: (schema) => reader.read(read(schema)),
    problem: (schema, value) => {
      const known = read(schema);

      if (reader.changes.isChanged(known)) {
        const problem = findProblem(reader.read(known), value, {
          findWords: findPartWords,
        });

        if (problem === null || isOneWay.isChanged(known)) {
          return problem;
        }

        return findWords(known, value) ?? problem;
      }

      const answer = ask(known, value);

      if (answer.isRight) {
        return null;
      }

      return answer.problem;
    },
  };
};
