import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { PlainObject } from "src/types/internal/PlainObject";

/** The fields in the order in which the schema has them, whichever was filled first. What an open object has besides them comes last. */
export const toObject = (
  { fields }: ObjectShape,
  filled: Map<string, unknown>,
): PlainObject => {
  const names = new Set([...fields.map(({ name }) => name), ...filled.keys()]);

  return Object.fromEntries(
    [...names].flatMap((name) => {
      if (filled.has(name)) {
        return [[name, filled.get(name)]];
      }

      return [];
    }),
  );
};
