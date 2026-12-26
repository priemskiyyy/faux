import type { ZodSchema } from "src/types/internal/ZodSchema";
import { readLazy } from "src/utils/internal/readLazy";
import { toKnown } from "src/utils/internal/toKnown";
import type { $ZodType } from "zod/v4/core";

const listInner = (schema: ZodSchema): $ZodType[] => {
  const { def } = schema._zod;

  if (def.type === "object") {
    return Object.values(def.shape);
  }

  if (def.type === "pipe") {
    return [def.in, def.out];
  }

  if (def.type === "lazy") {
    return [readLazy(schema)];
  }

  if (def.type === "union") {
    return [...def.options];
  }

  if (def.type === "intersection") {
    return [def.left, def.right];
  }

  if (def.type === "tuple") {
    if (def.rest === null) {
      return [...def.items];
    }

    return [...def.items, def.rest];
  }

  if (def.type === "array") {
    return [def.element];
  }

  if (def.type === "record" || def.type === "map") {
    return [def.keyType, def.valueType];
  }

  if (def.type === "set") {
    return [def.valueType];
  }

  if ("innerType" in def) {
    return [def.innerType];
  }

  return [];
};

/** Knows where what comes out of a schema is something else than what goes in. Zod takes what goes in, so it cannot say whether what came out is right. */
export class Changes {
  #known = new WeakMap<ZodSchema, boolean>();
  isChange: (schema: ZodSchema) => boolean;

  constructor(isChange: (schema: ZodSchema) => boolean) {
    this.isChange = isChange;
  }

  isChanged(schema: ZodSchema): boolean {
    const wasChanged = this.#known.get(schema);

    if (wasChanged !== undefined) {
      return wasChanged;
    }

    const seen = new Set<ZodSchema>();
    const isChanged = this.#hasChange(schema, seen);

    // While it is looked at, one that holds itself knows nothing about itself, so only a whole answer is kept.
    for (const one of isChanged ? [schema] : seen) {
      this.#known.set(one, isChanged);
    }

    return isChanged;
  }

  #hasChange(schema: ZodSchema, seen: Set<ZodSchema>): boolean {
    const wasChanged = this.#known.get(schema);

    if (wasChanged !== undefined || seen.has(schema)) {
      return wasChanged === true;
    }

    seen.add(schema);

    if (this.isChange(schema)) {
      return true;
    }

    return listInner(schema).some((one) => {
      const inner = toKnown(one);

      // What goes into `z.preprocess()` may be anything, also what comes out.
      return (
        inner._zod.def.type !== "transform" && this.#hasChange(inner, seen)
      );
    });
  }
}
