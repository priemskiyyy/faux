import { isZodSchema } from "src/utils/internal/isZodSchema";
import type { $ZodType } from "zod/v4/core";

/** Zod types what is inside of a schema as "any schema". This is the same one, as one of the kinds that there are. */
export const toKnown = (schema: $ZodType) => {
  if (!isZodSchema(schema)) {
    throw new TypeError("This is not a schema of Zod 4.");
  }

  return schema;
};
