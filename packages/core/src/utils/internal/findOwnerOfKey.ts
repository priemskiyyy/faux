import type { ListShape } from "src/types/internal/ListShape";
import { isById } from "src/utils/internal/isById";
import { listObjects } from "src/utils/internal/listObjects";
import type { View } from "src/utils/internal/View";

/** In a map of customers by their ids, a key is the id of the customer beside it. */
export const findOwnerOfKey = (view: View, shape: ListShape, name: string) => {
  const value = shape.each?.[1];

  if (value === undefined || !isById(shape)) {
    return null;
  }

  // There may also be nobody, and then the key still says of whom.
  const owners = [value, ...listObjects(value)].map((one) =>
    view.findOwner(one, name),
  );

  return owners.find((owner) => owner !== null) ?? null;
};
