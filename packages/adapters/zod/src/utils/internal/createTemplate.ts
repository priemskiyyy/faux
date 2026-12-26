import type { Hint, Shape } from "@priemskiyyy/faux";
import type { ValueShape } from "src/types/internal/ValueShape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { createNumber } from "src/utils/internal/createNumber";

type Number = Hint["number"];
type List = (shape: ValueShape) => unknown[];

/** What stands in this part, and `null` where nobody can write it into a text. */
const writePart = (part: Shape, number: Number, list: List): string | null => {
  if (part.is === "literal" && part.value === undefined) {
    return "";
  }

  if (part.is === "literal") {
    return `${part.value}`;
  }

  if (part.is === "union") {
    const one = part.of[number(0, part.of.length - 1)];

    if (one === undefined) {
      return null;
    }

    return writePart(one, number, list);
  }

  if (part.is === "value") {
    const value = list(part).find((one) => one !== undefined && part.fits(one));

    if (value === undefined) {
      return null;
    }

    return `${value}`;
  }

  if (part.is === "object" || part.is === "list" || part.is === "link") {
    return null;
  }

  return assertUnreachable(part);
};

/** Texts for `z.templateLiteral()`. Zod only looks at how one is written, and not at the limits of a number in it. */
export const createTemplate = (parts: Shape[]) => {
  const write = (number: Number, list: List) => {
    const texts = parts.map((part) => writePart(part, number, list));

    if (texts.includes(null)) {
      return [];
    }

    return [texts.join("")];
  };

  const readable = (hint: Hint) =>
    write(hint.number, (one) => {
      // The number of an id counts, so that there is one for everybody.
      if (hint.name === "id" && one.type === "number") {
        return [hint.index, ...one.readable(hint)];
      }

      return one.readable(hint);
    });

  return {
    readable,
    smallest: () => write(createNumber("smallest"), (one) => one.smallest()),
    largest: () => write(createNumber("largest"), (one) => one.largest()),
    make: (seed: string) =>
      write(createNumber(seed), (one) => [one.make(seed)]),
  };
};
