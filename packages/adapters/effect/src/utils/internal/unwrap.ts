import type { EffectSchema } from "src/types/internal/EffectSchema";
import type { Node } from "src/types/internal/Node";
import { findSchema } from "src/utils/internal/findSchema";
import { isObject } from "src/utils/internal/isObject";

/** `Schema.optionalKey(CustomerId)` is about a `CustomerId`, and so are the other wrappers. Gives every one from the outside to the inside. */
export const unwrap = ({ ast, schema }: Node) => {
  const all: EffectSchema[] = [];
  let next = schema;

  while (next !== null && !all.includes(next)) {
    all.push(next);

    const { to, schema: inner }: Record<string, unknown> = isObject(next)
      ? next
      : {};

    next = findSchema(to ?? inner, ast);
  }

  return all;
};
