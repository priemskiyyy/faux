import type { Shape } from "src/types/Shape";
import { isNamedAfter } from "src/utils/internal/isNamedAfter";
import { listObjects } from "src/utils/internal/listObjects";

const holds = (shape: Shape, key: unknown): boolean => {
  if (shape.is === "union") {
    return shape.of.some((one) => holds(one, key));
  }

  if (shape.is === "list") {
    return [...(shape.each ?? []), shape.of].some((one) => holds(one, key));
  }

  return shape.key === key;
};

/** Whether something has a field for a schema, and calls it by this name: the `tags` of a project. */
export const isHeldAs = (shape: Shape, { key }: Shape, name: string) =>
  listObjects(shape).some(({ fields }) =>
    fields.some(
      (field) => isNamedAfter(field.name, name) && holds(field.shape, key),
    ),
  );
