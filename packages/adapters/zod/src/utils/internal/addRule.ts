import type { Shape } from "@priemskiyyy/faux";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";

type Rule = (value: unknown) => boolean;

const joinRules =
  (first: Rule | null, second: Rule): Rule =>
  (value) => {
    if (first !== null && !first(value)) {
      return false;
    }

    return second(value);
  };

const addToMembers = (members: Shape[], rule: Rule) =>
  members.flatMap((one) => {
    if (one.is === "literal" && !rule(one.value)) {
      return [];
    }

    return [addRule(one, rule)];
  });

/** The same shape with one more rule. It keeps its key, so a row is still that row. */
export const addRule = (shape: Shape, rule: Rule): Shape => {
  if (shape.is === "literal") {
    return shape;
  }

  if (shape.is === "link") {
    return shape;
  }

  if (shape.is === "union") {
    let members: Shape[] | null = null;

    return {
      key: shape.key,
      is: "union",
      // It may hold itself, so its members are read when somebody asks.
      get of() {
        members = members ?? addToMembers(shape.of, rule);

        return members;
      },
    };
  }

  if (shape.is === "object") {
    const { rest, wrap } = shape;

    return {
      key: shape.key,
      is: "object",
      get fields() {
        return shape.fields;
      },
      fits: joinRules(shape.fits, rule),
      ...(rest === undefined ? {} : { rest }),
      ...(wrap === undefined ? {} : { wrap }),
    };
  }

  if (shape.is === "value") {
    return { ...shape, fits: joinRules(shape.fits, rule) };
  }

  if (shape.is === "list") {
    return { ...shape, fits: joinRules(shape.fits, rule) };
  }

  return assertUnreachable(shape);
};
