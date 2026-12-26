import type { Origin } from "src/types/internal/Origin";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Shape } from "src/types/Shape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { findTaken } from "src/utils/internal/findTaken";
import { getField } from "src/utils/internal/getField";
import { isList } from "src/utils/internal/isList";
import { isNobody } from "src/utils/internal/isNobody";
import { isPlain } from "src/utils/internal/isPlain";
import { isWholeRight } from "src/utils/internal/isWholeRight";
import { listObjects } from "src/utils/internal/listObjects";
import type { View } from "src/utils/internal/View";
import { WRAPS } from "src/utils/internal/WRAPS";

const countMissing = (shape: Shape, value: unknown) => {
  if (shape.is !== "object" || !isPlain(value)) {
    return 0;
  }

  return shape.fields.filter(
    ({ name, isOptional }) => !isOptional && !Object.hasOwn(value, name),
  ).length;
};

/** Decides what a schema can hold of the things that were said. What is missing is no mistake, because it is filled up later. */
export class Judge {
  #view: View;
  #origins: WeakMap<object, Origin>;
  /** What was asked before, by the value, the key of the shape and the field. Something in itself in many ways is asked for without an end otherwise. */
  #known = new WeakMap<object, Map<unknown, Map<string, boolean>>>();

  constructor(view: View, origins: WeakMap<object, Origin>) {
    this.#view = view;
    this.#origins = origins;
  }

  canHold(shape: Shape, value: unknown, field: string): boolean {
    if (value === undefined) {
      return true;
    }

    if (typeof value !== "object" || value === null) {
      return this.#look(shape, value, field);
    }

    const known =
      this.#known.get(value) ?? new Map<unknown, Map<string, boolean>>();

    const fields = known.get(shape.key) ?? new Map<string, boolean>();
    const before = fields.get(field);

    if (before !== undefined) {
      return before;
    }

    // Something that holds itself is asked for again before there is an answer, and only the rest of it can be wrong.
    this.#known.set(value, known.set(shape.key, fields.set(field, true)));

    const isRight = this.#look(shape, value, field);

    fields.set(field, isRight);

    return isRight;
  }

  #look(shape: Shape, value: unknown, field: string): boolean {
    if (shape.is === "literal") {
      return Object.is(shape.value, value);
    }

    if (shape.is === "value") {
      return shape.fits(value);
    }

    if (shape.is === "link") {
      return typeof value === "string" || typeof value === "number";
    }

    if (shape.is === "union") {
      return shape.of.some((one) => this.canHold(one, value, field));
    }

    if (shape.is === "list") {
      return (
        isList(value) &&
        shape.wrap?.kind === WRAPS.get(value)?.wrap?.kind &&
        value.every((one: unknown, at) =>
          this.canHold(shape.each?.[at] ?? shape.of, one, field),
        )
      );
    }

    if (shape.is === "object") {
      return (
        isPlain(value) &&
        this.findUnknown(shape, value, field) === null &&
        shape.fields.every(({ name, shape: inner }) =>
          this.canHold(inner, getField(value, name), name),
        )
      );
    }

    return assertUnreachable(shape);
  }

  /** The first thing somebody said that neither this part nor the row behind it has. */
  findUnknown(shape: Shape, value: PlainObject, field: string) {
    // A made one goes in as it is, and only the part that fits is taken.
    if (this.#origins.has(value)) {
      return null;
    }

    const row = this.#view.findOwner(shape, field);

    // One state of a row is no part of it, so what only the other states have is wrong in it.
    const isState =
      row !== null && listObjects(row.shape).some((one) => one === shape);

    const owner = isState ? null : row;

    const known = owner === null ? [shape] : [shape, owner.shape];

    const isUnknown = (name: string) =>
      known.every((one) => findTaken(one, name).length === 0);

    return Object.keys(value).find(isUnknown) ?? null;
  }

  canHoldIn(shape: Shape, name: string, value: unknown) {
    return findTaken(shape, name).some((one) => this.canHold(one, value, name));
  }

  /** Whether nothing would have to be changed in it, if it were there: an empty list is not right where one is needed. */
  isRightIn(shape: Shape, name: string, value: unknown) {
    return findTaken(shape, name).some(
      (one) => this.canHold(one, value, name) && isWholeRight(one, value),
    );
  }

  /** Those of a union that have the most of a value. The rest of it is filled up, or left out. */
  getClosest<One extends Shape>(shapes: One[], value: unknown, field: string) {
    const scores = shapes.map((shape) => this.#score(shape, value, field));
    const best = Math.max(...scores);

    return shapes.filter((_, at) => scores[at] === best);
  }

  /** Those of a union that a whole value may come from. Nothing of it is missing, so a member that needs more than it has is another one. */
  getOrigin<One extends Shape>(shapes: One[], value: unknown, field: string) {
    const closest = this.getClosest(shapes, value, field);
    const missing = closest.map((shape) => countMissing(shape, value));
    const least = Math.min(...missing);

    return closest.filter((_, at) => missing[at] === least);
  }

  #score(shape: Shape, value: unknown, field: string) {
    const whole = this.canHold(shape, value, field) ? 1000 : 0;

    // An id that is any text takes "unassigned", too, but whoever names the word is closer.
    if (value !== undefined && whole > 0 && isNobody(shape, value)) {
      return whole + 1;
    }

    if (!isPlain(value)) {
      return whole;
    }

    const held = Object.entries(value).filter(([name, one]) =>
      this.canHoldIn(shape, name, one),
    );

    // A plain object takes an instance of a class, too, but its own class is closer.
    const isOwnKind =
      shape.is === "object" &&
      shape.wrap !== undefined &&
      shape.wrap.kind === WRAPS.get(value)?.wrap?.kind;

    return whole + held.length + (isOwnKind ? 1 : 0);
  }
}
