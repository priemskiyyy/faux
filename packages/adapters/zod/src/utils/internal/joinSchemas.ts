import type { ZodSchema } from "src/types/internal/ZodSchema";
import { toKnown } from "src/utils/internal/toKnown";
import { $ZodCheck, util } from "zod/v4/core";
import type { $ZodType, $ZodTypeDef } from "zod/v4/core";

const JOINED = new Set(["string", "number", "bigint", "date"]);

/** `z.number().min(5).and(z.number().max(6))` as `z.number().min(5).max(6)`, so that the limits of both are known at once. */
export const joinSchemas = (left: ZodSchema, right: ZodSchema) => {
  const [first, second] = [left._zod.def, right._zod.def];

  if (first.type !== second.type || !JOINED.has(first.type)) {
    return null;
  }

  // `z.email()` is a check itself.
  const own = right instanceof $ZodCheck ? [right] : [];
  const checks = [...(first.checks ?? []), ...own, ...(second.checks ?? [])];
  const def: $ZodTypeDef = { ...first, checks };

  return toKnown(util.clone<$ZodType>(left, def));
};
