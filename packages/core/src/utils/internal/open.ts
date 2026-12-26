import type { Shape } from "src/types/Shape";
import { CLOSED } from "src/utils/internal/CLOSED";
import { findTaken } from "src/utils/internal/findTaken";
import { hasParts } from "src/utils/internal/hasParts";
import { holdsWrap } from "src/utils/internal/holdsWrap";
import { isPlain } from "src/utils/internal/isPlain";
import { isSame } from "src/utils/internal/isSame";
import { mapParts } from "src/utils/internal/mapParts";
import { OPENED } from "src/utils/internal/OPENED";
import { overwrite } from "src/utils/internal/overwrite";
import { WRAPS } from "src/utils/internal/WRAPS";

const listMembers = (shape: Shape): Shape[] => {
  if (shape.is === "union") {
    return shape.of.flatMap(listMembers);
  }

  return [shape];
};

/** Whether all of this is written down as fields. An object can also be a record, where any name will do. */
const isWritten = (shapes: Shape[], value: object) => {
  const objects = shapes.filter(
    (one) => one.is === "object" && one.wrap === undefined,
  );

  return (
    objects.length > 0 &&
    isPlain(value) &&
    Object.keys(value).every((name) =>
      objects.some((one) => findTaken(one, name).length > 0),
    )
  );
};

const openAs = (shape: Shape, value: object) => {
  if (shape.is !== "object" && shape.is !== "list") {
    return null;
  }

  const parts = shape.wrap?.open(value) ?? null;

  if (parts === null) {
    return null;
  }

  // An instance may hold more than its fields, and one of a subclass always does.
  if (shape.is === "object" && isPlain(parts)) {
    const fields = Object.entries(parts).filter(
      ([name]) => findTaken(shape, name).length > 0,
    );

    return { shape, parts: Object.fromEntries(fields) };
  }

  return { shape, parts };
};

/** What of them a real thing is, and what is in it. */
const findWrap = (shapes: Shape[], value: object) => {
  // A plain pair looks like a real one.
  if (WRAPS.has(value) || isWritten(shapes, value)) {
    return null;
  }

  for (const shape of shapes) {
    const found = openAs(shape, value);

    if (found !== null) {
      return found;
    }
  }

  return null;
};

const listInner = (shapes: Shape[], name: string | number) =>
  shapes.flatMap((shape) => {
    if (shape.is === "list" && typeof name === "number") {
      return [shape.each?.[name] ?? shape.of];
    }

    return findTaken(shape, `${name}`);
  });

const openOne = (
  shapes: Shape[],
  value: unknown,
  met: Map<unknown, unknown>,
): unknown => {
  if (typeof value !== "object" || value === null || met.has(value)) {
    return met.get(value) ?? value;
  }

  // It may hold itself.
  met.set(value, value);

  const members = shapes.flatMap(listMembers);
  const found = findWrap(members, value);
  const known = OPENED.get(value);
  const parts = found?.parts ?? value;

  // A made one also goes in where only a part of it is asked for, and no class.
  if (!hasParts(parts)) {
    return known ?? value;
  }

  const inside = found === null ? members : [found.shape];

  const plain = mapParts(parts, (one, name) =>
    openOne(listInner(inside, name), one, met),
  );

  // What it is known as may be of another class: the one that this one extends.
  const isKnown =
    known !== undefined &&
    known !== value &&
    WRAPS.get(known)?.wrap?.kind === found?.shape.wrap?.kind;

  if (isKnown && hasParts(known)) {
    // Somebody may have changed it since, and then it is as they left it. A class may have made copies of what it was given.
    if (!isSame(known, plain)) {
      overwrite(known, plain);
    }

    met.set(value, known);

    return known;
  }

  met.set(value, plain);

  if (found !== null) {
    WRAPS.set(plain, found.shape);
    CLOSED.set(plain, value);
  }

  if (found !== null && known === undefined) {
    OPENED.set(value, plain);
  }

  return plain;
};

/** What goes into Faux: the plain things for whatever somebody says by hand or gives back. The very same where there is nothing to unwrap. */
export const open = (shape: Shape, value: unknown) => {
  if (!holdsWrap(shape)) {
    return value;
  }

  return openOne([shape], value, new Map());
};
