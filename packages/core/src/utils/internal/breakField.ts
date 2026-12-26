import type { Entity } from "src/types/internal/Entity";
import type { PlainObject } from "src/types/internal/PlainObject";
import { close } from "src/utils/internal/close";

/** One of these is wrong for almost everything. */
const WRONG = ["", " ", -1, 0.5, "nonsense", null, {}, [], Symbol("wrong")];

/** The same with a wrong value in one field, or `null` where everything is right, as with `z.unknown()`. */
export const breakField = (
  { reader, schema, shape }: Entity,
  right: PlainObject,
  name: string,
) => {
  for (const wrong of WRONG) {
    const broken = close(shape, { ...right, [name]: wrong });

    if (reader.problem(schema, broken) !== null) {
      return broken;
    }
  }

  return null;
};
