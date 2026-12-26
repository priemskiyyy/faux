import type { Entity } from "src/types/internal/Entity";
import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";
import { listLiterals } from "src/utils/internal/listLiterals";
import { listObjects } from "src/utils/internal/listObjects";

/** Whether all that something has is a field of a kind, too. A `type` that is always the same says only what it is. */
export const isInside = (part: Shape, { shape }: Entity) =>
  listObjects(part).every(({ fields }) =>
    fields.every((field) => {
      const isFixed = listLiterals(field.shape)?.length === 1;

      return isFixed || findFields(shape, field.name).length > 0;
    }),
  );
