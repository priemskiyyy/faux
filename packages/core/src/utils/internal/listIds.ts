import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";
import { findId } from "src/utils/internal/findId";

/** Each id schema of something that has an id in every state. Mostly one, and several for a cat or a dog. */
export const listIds = (shape: Shape): Shape[] => {
  if (findId(shape) === null) {
    return [];
  }

  const ids = findFields(shape, "id").map((id): [unknown, Shape] => [
    id.key,
    id,
  ]);

  return [...new Map(ids).values()];
};
