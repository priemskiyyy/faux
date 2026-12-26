import type { Shape } from "src/types/Shape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

const KNOWN = new WeakMap<Shape, boolean>();

const listInner = (shape: Shape): Shape[] => {
  if (shape.is === "union") {
    return shape.of;
  }

  if (shape.is === "list") {
    return [...(shape.each ?? []), shape.of];
  }

  if (shape.is === "object") {
    const fields = shape.fields.map((field) => field.shape);

    if (shape.rest === undefined) {
      return fields;
    }

    return [...fields, shape.rest()];
  }

  if (shape.is === "literal" || shape.is === "value" || shape.is === "link") {
    return [];
  }

  return assertUnreachable(shape);
};

const isWrapped = (shape: Shape) => {
  if (shape.is === "object" || shape.is === "list") {
    return shape.wrap !== undefined;
  }

  return false;
};

/** Whether there is anything to wrap in it, however deep. Nearly always there is nothing, and then nobody has to look at the values. */
export const holdsWrap = (start: Shape) => {
  const known = KNOWN.get(start);

  if (known !== undefined) {
    return known;
  }

  const met = new Map<unknown, Shape>();
  const open = [start];

  for (let shape = open.pop(); shape !== undefined; shape = open.pop()) {
    if (isWrapped(shape)) {
      KNOWN.set(start, true);

      return true;
    }

    if (!met.has(shape.key)) {
      met.set(shape.key, shape);
      open.push(...listInner(shape));
    }
  }

  // Where there is nothing in the whole, there is nothing in any part of it.
  for (const shape of [start, ...met.values()]) {
    KNOWN.set(shape, false);
  }

  return false;
};
