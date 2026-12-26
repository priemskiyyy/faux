import { isZodSchema } from "src/utils/internal/isZodSchema";

/** `z.coerce.number()` takes a text and gives a number. */
export const isCoerced = (schema: unknown) => {
  if (!isZodSchema(schema)) {
    return false;
  }

  const { def } = schema._zod;

  return "coerce" in def && def.coerce;
};
