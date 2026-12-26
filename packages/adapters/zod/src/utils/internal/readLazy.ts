import type { ZodSchema } from "src/types/internal/ZodSchema";
import type { $ZodType } from "zod/v4/core";

/** What is behind `z.lazy()`. Zod remembers it, because the function makes a new schema every time. */
export const readLazy = (schema: ZodSchema): $ZodType => {
  if ("innerType" in schema._zod) {
    return schema._zod.innerType;
  }

  return schema;
};
