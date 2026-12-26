import type { ZodSchema } from "src/types/internal/ZodSchema";
import { createRule } from "src/utils/internal/createRule";
import { readLazy } from "src/utils/internal/readLazy";
import { toKnown } from "src/utils/internal/toKnown";

type Wrapper = Extract<
  ZodSchema["_zod"]["def"],
  { innerType: unknown }
>["type"];

/** Whether something is still missing on the other side of each wrapper. A default is there then, so it is not. */
const LETS_THROUGH = {
  optional: true,
  nullable: true,
  readonly: true,
  catch: true,
  default: false,
  prefault: false,
  nonoptional: false,
  success: false,
  promise: false,
} satisfies Record<Wrapper, boolean>;

/** After one of these, nobody knows what the right side is given. */
const TURNS = new Set<string>(["transform", "pipe"]);

const isCodec = (def: object) =>
  "transform" in def && def.transform !== undefined;

export const isOptional = (schema: ZodSchema): boolean => {
  const { def } = schema._zod;

  if (def.type === "optional") {
    const { checks = [] } = def;

    return checks.length === 0 || createRule(schema)(undefined);
  }

  if ("innerType" in def) {
    return LETS_THROUGH[def.type] && isOptional(toKnown(def.innerType));
  }

  if (def.type === "union") {
    return def.options.some((one) => isOptional(toKnown(one)));
  }

  if (def.type === "lazy") {
    return isOptional(toKnown(readLazy(schema)));
  }

  if (def.type !== "pipe" || !isOptional(toKnown(def.out))) {
    return false;
  }

  const before = toKnown(def.in);
  const isKept = !TURNS.has(before._zod.def.type) && !isCodec(def);

  // Without a transform, the left side has to take nothing, too.
  return !isKept || isOptional(before);
};
