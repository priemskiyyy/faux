import type { Entity } from "src/types/internal/Entity";
import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";
import { listObjects } from "src/utils/internal/listObjects";
import { omitLiteral } from "src/utils/internal/omitLiteral";

/** The key of what is there when it is there, because it may be optional in one of the two only. */
const toKey = (shape: Shape) => {
  const present = omitLiteral(shape, undefined);

  if (present.is !== "union" || present.of.length !== 1) {
    return present.key;
  }

  return present.of[0]?.key;
};

/** Whether something has more of a kind than its id: the very same schema for the same field. */
export const isTakenFrom = (part: Shape, { shape }: Entity) =>
  listObjects(part).some(({ fields }) =>
    fields.some(
      ({ name, shape: inner }) =>
        name !== "id" &&
        findFields(shape, name).some((field) => toKey(field) === toKey(inner)),
    ),
  );
