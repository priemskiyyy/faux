import type { Hint, Shape } from "@priemskiyyy/faux";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { getDepth } from "src/utils/internal/getDepth";

/** Deeper than this, nothing small goes through a transform. */
const DEEPEST = 6;

/** Small values of any shape, for what goes through a transform. They belong to nobody. A value may ask for the samples of its own parts, so the hint carries how deep that is. */
export const listSamples = (shape: Shape, around: Hint): unknown[] => {
  const depth = getDepth(around);

  if (depth > DEEPEST) {
    return [];
  }

  const hint = { ...around, depth: depth + 1 };

  if (shape.is === "literal") {
    return [shape.value];
  }

  if (shape.is === "value") {
    const seed = `${hint.owner}/${hint.name}/${hint.index}`;

    return [...shape.readable(hint), shape.make(seed)].filter(
      (one) => one !== undefined && shape.fits(one),
    );
  }

  if (shape.is === "union") {
    const first = hint.number(0, Math.max(0, shape.of.length - 1));

    return [...shape.of.slice(first), ...shape.of.slice(0, first)].flatMap(
      (one) => listSamples(one, hint),
    );
  }

  if (shape.is === "link") {
    return [];
  }

  if (shape.is === "list") {
    const { least, most, wrap } = shape;

    const createLists = (length: number) => {
      const parts = Array.from({ length }, (_, at) => {
        const samples = listSamples(shape.each?.[at] ?? shape.of, {
          ...hint,
          index: hint.index * 10 + at,
        });

        // In a set each is there once, so the second one starts with the second.
        const first = wrap === undefined ? 0 : at % samples.length;

        return [...samples.slice(first), ...samples.slice(0, first)];
      });

      return keepRight(combine(parts).map(wrap?.close ?? toSame), shape.fits);
    };

    // An empty one says little to a transform that looks into it.
    if (depth > 0 || least > 0 || most === 0) {
      return createLists(least);
    }

    return [...createLists(1), ...createLists(0)];
  }

  if (shape.is === "object") {
    const fields = shape.fields.filter(({ isOptional }) => !isOptional);

    const parts = fields.map(({ name, shape: inner }) =>
      listSamples(inner, { ...hint, owner: hint.name, name }),
    );

    const objects = combine(parts).map((values) =>
      Object.fromEntries(fields.map(({ name }, at) => [name, values[at]])),
    );

    return keepRight(objects.map(shape.wrap?.close ?? toSame), shape.fits);
  }

  return assertUnreachable(shape);
};

const toSame = (plain: unknown) => plain;

const keepRight = (
  values: unknown[],
  fits: ((value: unknown) => boolean) | null,
) => values.filter((value) => fits === null || fits(value));

/** The first of each, then the second of each. Nothing where one has none. */
const combine = (parts: unknown[][]): unknown[][] => {
  if (parts.some((some) => some.length === 0)) {
    return [];
  }

  const most = Math.max(1, ...parts.map((some) => some.length));

  return Array.from({ length: most }, (_, turn) =>
    parts.map((some) => some[turn % some.length]),
  );
};
