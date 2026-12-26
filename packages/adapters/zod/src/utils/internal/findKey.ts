import type { ZodSchema } from "src/types/internal/ZodSchema";
import { toKnown } from "src/utils/internal/toKnown";

/** `.describe()` and `.meta()` make a new object that takes the same values, so it is the same schema. One more rule makes it another one. */
export const findKey = (schema: ZodSchema): ZodSchema => {
  const { parent, def } = schema._zod;

  if (parent === undefined) {
    return schema;
  }

  const before = toKnown(parent);
  const checks = def.checks ?? [];
  const earlier = before._zod.def.checks ?? [];

  const isSame =
    before._zod.def.type === def.type &&
    checks.length === earlier.length &&
    checks.every((check, at) => check === earlier[at]);

  if (isSame) {
    return findKey(before);
  }

  return schema;
};
