import type { ZodSchema } from "src/types/internal/ZodSchema";
import { toKnown } from "src/utils/internal/toKnown";
import { $ZodCustom, _refine, util } from "zod/v4/core";
import type { $ZodType, $ZodTypeDef } from "zod/v4/core";

export const withRule = (
  schema: ZodSchema,
  rule: (value: unknown) => boolean,
) => {
  const { def } = schema._zod;
  const checks = [...(def.checks ?? []), _refine($ZodCustom, rule, {})];
  const next: $ZodTypeDef = { ...def, checks };

  return toKnown(util.clone<$ZodType>(schema, next));
};
