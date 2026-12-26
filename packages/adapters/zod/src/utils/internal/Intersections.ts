import type { Shape } from "@priemskiyyy/faux";
import type { ListShape } from "src/types/internal/ListShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { ValueShape } from "src/types/internal/ValueShape";
import { addRule } from "src/utils/internal/addRule";
import { findProblem } from "src/utils/internal/findProblem";
import { isOfType } from "src/utils/internal/isOfType";

type Options = {
  /** Two texts, or two numbers, as one that has the limits of both. */
  join: (left: ValueShape, right: ValueShape) => Shape | null;
  /** What is left of two that have nothing in common, such as a text and an object. */
  clash: (left: Shape) => Shape;
  /** The fields that only the right one has, and what is left of them beside the left one. */
  pick: (
    fields: ObjectShape["fields"],
    left: ObjectShape,
  ) => ObjectShape["fields"];
  /** What stands under any other name, where only one of the two is open. */
  pickRest: (rest: () => Shape) => (() => Shape) | undefined;
};

/** Those that say little of what they hold, so that something more certain may take their place. */
const OPEN = new Set(["any", "unknown", "custom", "record"]);

const isOpen = (shape: Shape): shape is ValueShape =>
  shape.is === "value" && OPEN.has(shape.type);

/** Those that say nothing at all, so that a customer is still that customer. */
const ANYTHING = new Set(["any", "unknown"]);

const findOpenRule = (shape: Shape) => {
  if (shape.is === "value" && ANYTHING.has(shape.type)) {
    return shape.fits;
  }

  return null;
};

const toRule = ({ fits }: { fits: ((value: unknown) => boolean) | null }) =>
  fits ?? (() => true);

const hasValue = (shape: Shape, value: unknown) => {
  if (shape.is === "literal") {
    return Object.is(shape.value, value);
  }

  return (
    shape.is === "value" && isOfType(shape.type, value) && shape.fits(value)
  );
};

/** `z.record(z.string(), …)`, which any object may be, too. */
const isRecordOfAny = (shape: Shape): shape is ListShape =>
  shape.is === "list" && shape.wrap?.kind === "record";

/** The same as an object that has no fields of its own, and takes any other name. */
const toOpenObject = (record: ListShape): ObjectShape => {
  const [, value] = record.of.is === "list" ? (record.of.each ?? []) : [];

  return {
    key: record.key,
    is: "object",
    fields: [],
    ...(value === undefined ? {} : { rest: () => value }),
    fits: (one) => findProblem(record, one) === null,
  };
};

const intersectValues = (left: ValueShape, right: ValueShape): Shape => {
  const fits = (value: unknown) => left.fits(value) && right.fits(value);

  return {
    ...left,
    key: Symbol("both"),
    fits,
    readable: (hint) => [...left.readable(hint), ...right.readable(hint)],
    make: (seed) =>
      [left.make(seed), right.make(seed)].find(
        (one) => one !== undefined && fits(one),
      ),
    smallest: () => [...left.smallest(), ...right.smallest()],
    largest: () => [...left.largest(), ...right.largest()],
  };
};

/** Something that is two at once: every field of the two, and a value that both take. The same two are the same one again, so that two that hold themselves end. */
export class Intersections {
  #known = new WeakMap<Shape, WeakMap<Shape, Shape>>();
  #options: Options;

  constructor(options: Options) {
    this.#options = options;
  }

  intersect(left: Shape, right: Shape) {
    if (left.key === right.key) {
      return left;
    }

    const all = this.#known.get(left) ?? new WeakMap<Shape, Shape>();
    const known = all.get(right);

    if (known !== undefined) {
      return known;
    }

    const both = this.#intersectNow(left, right);

    all.set(right, both);
    this.#known.set(left, all);

    return both;
  }

  #intersectNow(left: Shape, right: Shape): Shape {
    const [isLeft, isAlsoRight] = [findOpenRule(left), findOpenRule(right)];

    if (isAlsoRight !== null) {
      return addRule(left, isAlsoRight);
    }

    if (isLeft !== null) {
      return addRule(right, isLeft);
    }

    if (left.is === "union") {
      const of = left.of.map((one) => this.intersect(one, right));

      return { key: Symbol("both"), is: "union", of };
    }

    if (right.is === "union") {
      const of = right.of.map((one) => this.intersect(left, one));

      return { key: Symbol("both"), is: "union", of };
    }

    if (left.is === "literal" || right.is === "literal") {
      return this.#intersectLiterals(left, right);
    }

    if (left.is === "object" && right.is === "object") {
      return this.#intersectObjects(left, right, Symbol("both"));
    }

    if (isRecordOfAny(left) && right.is === "object") {
      return this.#openUp(right, left);
    }

    if (left.is === "object" && isRecordOfAny(right)) {
      return this.#openUp(left, right);
    }

    if (left.is === "list" && right.is === "list") {
      if (left.wrap?.kind !== right.wrap?.kind) {
        return this.#options.clash(left);
      }

      return this.#intersectLists(left, right);
    }

    if (left.is === "value" && right.is === "value") {
      return this.#intersectSingles(left, right);
    }

    if (isOpen(right)) {
      return addRule(left, right.fits);
    }

    if (isOpen(left)) {
      return addRule(right, left.fits);
    }

    return this.#options.clash(left);
  }

  #intersectLiterals(left: Shape, right: Shape): Shape {
    if (left.is === "literal" && hasValue(right, left.value)) {
      return left;
    }

    if (right.is === "literal" && hasValue(left, right.value)) {
      return right;
    }

    return { key: Symbol("both"), is: "union", of: [] };
  }

  #intersectSingles(left: ValueShape, right: ValueShape) {
    const isSame = left.type === right.type;

    if (!isSame && !isOpen(left) && !isOpen(right)) {
      return this.#options.clash(left);
    }

    return this.#options.join(left, right) ?? intersectValues(left, right);
  }

  /** A record says nothing of the fields. So a customer that takes more of them is a customer all the same. */
  #openUp(object: ObjectShape, record: ListShape) {
    return this.#intersectObjects(object, toOpenObject(record), object.key);
  }

  #intersectObjects(
    left: ObjectShape,
    right: ObjectShape,
    key: unknown,
  ): Shape {
    const [isLeft, isAlsoRight] = [toRule(left), toRule(right)];

    const readFields = () => {
      const both = left.fields.map((field) => {
        const other = right.fields.find(({ name }) => name === field.name);

        if (other === undefined) {
          return field;
        }

        return {
          name: field.name,
          isOptional: field.isOptional && other.isOptional,
          shape: this.intersect(field.shape, other.shape),
        };
      });

      const others = right.fields.filter(
        ({ name }) => !left.fields.some((field) => field.name === name),
      );

      return [...both, ...this.#options.pick(others, left)];
    };

    let fields: ReturnType<typeof readFields> | null = null;

    return {
      key,
      is: "object",
      // Both may hold themselves, so the fields are read when somebody asks.
      get fields() {
        fields = fields ?? readFields();

        return fields;
      },
      ...this.#toRest(left, right),
      fits: (value) => isLeft(value) && isAlsoRight(value),
    };
  }

  #toRest({ rest: left }: ObjectShape, { rest: right }: ObjectShape) {
    if (left !== undefined && right !== undefined) {
      return { rest: () => this.intersect(left(), right()) };
    }

    const one = left ?? right;
    const rest = one === undefined ? undefined : this.#options.pickRest(one);

    if (rest === undefined) {
      return {};
    }

    return { rest };
  }

  #intersectLists(left: ListShape, right: ListShape): Shape {
    const [isLeft, isAlsoRight] = [toRule(left), toRule(right)];
    const most = Math.min(left.most ?? Infinity, right.most ?? Infinity);

    const known = Math.max(left.each?.length ?? 0, right.each?.length ?? 0);

    const readAt = (at: number) =>
      this.intersect(left.each?.[at] ?? left.of, right.each?.[at] ?? right.of);

    const each = Array.from({ length: Math.min(known, most) }, (_, at) =>
      readAt(at),
    );

    const readRest = () => this.intersect(left.of, right.of);

    return {
      key: Symbol("both"),
      is: "list",
      // Both may hold themselves here, too.
      get of() {
        return readRest();
      },
      ...(each.length === 0 ? {} : { each }),
      ...(left.wrap === undefined ? {} : { wrap: left.wrap }),
      least: Math.max(left.least, right.least),
      most: Number.isFinite(most) ? most : null,
      fits: (value) => isLeft(value) && isAlsoRight(value),
    };
  }
}
