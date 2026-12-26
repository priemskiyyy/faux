import type { ListShape } from "src/types/internal/ListShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Shape } from "src/types/Shape";
import { CLOSED } from "src/utils/internal/CLOSED";
import { holdsWrap } from "src/utils/internal/holdsWrap";
import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";
import { mapParts } from "src/utils/internal/mapParts";
import { OPENED } from "src/utils/internal/OPENED";
import { WRAPS } from "src/utils/internal/WRAPS";

type Wrapped = ListShape | ObjectShape;

const wrapUp = (parts: PlainObject | unknown[], shape: Wrapped | undefined) => {
  if (shape?.is === "list" && isList(parts)) {
    return shape.wrap?.close(parts);
  }

  if (shape?.is === "object" && isPlain(parts)) {
    return shape.wrap?.close(parts);
  }

  return parts;
};

const closeOne = (value: unknown): unknown => {
  if (!isPlain(value) && !isList(value)) {
    return value;
  }

  const known = CLOSED.get(value);

  if (known !== undefined) {
    return known;
  }

  // It may hold itself.
  CLOSED.set(value, value);

  const closed = wrapUp(mapParts(value, closeOne), WRAPS.get(value));

  CLOSED.set(value, closed);

  if (typeof closed === "object" && closed !== null) {
    OPENED.set(closed, value);
  }

  return closed;
};

/** What leaves Faux: the plain things from inside, with every class and every set as what it is. A rule, a function and a test see only these. */
export const close = (shape: Shape, value: unknown) => {
  if (!holdsWrap(shape)) {
    return value;
  }

  const closed = closeOne(value);

  if (closed !== value || !isPlain(value)) {
    return closed;
  }

  // Somebody may put a set into it later, and inside of Faux there is none.
  const copy = { ...value };

  CLOSED.set(value, copy);
  OPENED.set(copy, value);

  return copy;
};
