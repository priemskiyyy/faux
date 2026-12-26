import type { ZodSchema } from "src/types/internal/ZodSchema";
import { ask } from "src/utils/internal/ask";
import { $ZodAny } from "zod/v4/core";

/** The rules of a schema alone, asked of what it gives out. Zod itself would take that for something new that comes in. */
export const createRule = ({ _zod: { def } }: ZodSchema) => {
  const rules = new $ZodAny({ type: "any", checks: def.checks ?? [] });

  return (value: unknown) => ask(rules, value).isRight;
};
