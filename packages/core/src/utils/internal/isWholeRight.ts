import type { Shape } from "src/types/Shape";
import { isList } from "src/utils/internal/isList";
import { isMet } from "src/utils/internal/isMet";
import { isPlain } from "src/utils/internal/isPlain";

/** Whether this is one of these and nothing is missing in it, so that a rule can say something about it. */
const isWhole = (shape: Shape, value: unknown): boolean => {
  if (shape.is === "union") {
    return shape.of.some((one) => isWhole(one, value));
  }

  if (shape.is === "object") {
    return (
      isPlain(value) &&
      shape.fields.every((field) => {
        if (!Object.hasOwn(value, field.name)) {
          return field.isOptional;
        }

        return isWhole(field.shape, value[field.name]);
      })
    );
  }

  if (shape.is === "list") {
    return (
      isList(value) &&
      value.every((one, at) => isWhole(shape.each?.[at] ?? shape.of, one))
    );
  }

  if (shape.is === "literal") {
    return shape.value === value;
  }

  return shape.is === "link" || shape.fits(value);
};

const isShortOrLong = (shape: Shape, value: unknown) => {
  if (shape.is !== "list" || !isList(value)) {
    return false;
  }

  return value.length < shape.least || value.length > (shape.most ?? Infinity);
};

/** Whether something that is there as a whole is as long as it has to be, and what its rule takes. A part of it may still become right. */
export const isWholeRight = (shape: Shape, value: unknown): boolean => {
  if (shape.is === "union") {
    const whole = shape.of.filter((one) => isWhole(one, value));

    return whole.length === 0 || whole.some((one) => isWholeRight(one, value));
  }

  if (isShortOrLong(shape, value)) {
    return false;
  }

  // Whether something is whole takes longer to find out than whether it is right.
  return isMet(shape, value) || !isWhole(shape, value);
};
