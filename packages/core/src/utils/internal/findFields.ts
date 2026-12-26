import type { Shape } from "src/types/Shape";

/** The field of an object, and of every member of a union that has it. */
export const findFields = (shape: Shape, name: string): Shape[] => {
  if (shape.is === "union") {
    return shape.of.flatMap((one) => findFields(one, name));
  }

  if (shape.is !== "object") {
    return [];
  }

  return shape.fields.flatMap((field) => {
    if (field.name === name) {
      return [field.shape];
    }

    return [];
  });
};
