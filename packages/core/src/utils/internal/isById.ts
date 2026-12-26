import type { ListShape } from "src/types/internal/ListShape";
import { findFields } from "src/utils/internal/findFields";
import { isOneThing } from "src/utils/internal/isOneThing";

/** Whether this is a key and whoever has it as their id, as in a map of customers by their ids. */
export const isById = (shape: ListShape) => {
  const [key, value] = shape.each ?? [];

  if (key === undefined || value === undefined || !isOneThing(shape)) {
    return false;
  }

  return findFields(value, "id").some((id) => id.key === key.key);
};
