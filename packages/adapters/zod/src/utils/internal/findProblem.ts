import type { Shape } from "@priemskiyyy/faux";
import type { ListShape } from "src/types/internal/ListShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { isRecord } from "src/utils/internal/isRecord";

type Options = {
  path?: string;
  /** What Zod says of a single value, where it can be asked for it. */
  findWords?: (schema: unknown, value: unknown) => string | null;
};

type Part = [name: string | number, shape: Shape, value: unknown];

const join = (path: string, name: string | number) => {
  if (path === "") {
    return `${name}`;
  }

  return `${path}.${name}`;
};

const say = (path: string, problem: string) => {
  if (path === "") {
    return problem;
  }

  return `${path}: ${problem}`;
};

const listParts = (
  shape: ObjectShape | ListShape,
  given: unknown,
): Part[] | null => {
  const value = shape.wrap === undefined ? given : shape.wrap.open(given);

  if (shape.is === "object") {
    if (!isRecord(value)) {
      return null;
    }

    return shape.fields.flatMap(({ name, isOptional, shape: inner }) => {
      if (isOptional && value[name] === undefined) {
        return [];
      }

      return [[name, inner, value[name]]];
    });
  }

  if (
    !Array.isArray(value) ||
    value.length < shape.least ||
    value.length > (shape.most ?? Infinity)
  ) {
    return null;
  }

  return value.map((one: unknown, at) => [
    at,
    shape.each?.[at] ?? shape.of,
    one,
  ]);
};

const findFirst = (parts: Part[], { path = "", ...options }: Options) => {
  for (const [name, shape, value] of parts) {
    const inner = { ...options, path: join(path, name) };
    const problem = findProblem(shape, value, inner);

    if (problem !== null) {
      return problem;
    }
  }

  return null;
};

/** The question that Zod answers, asked of each part. For a schema that changes a value, where Zod cannot say whether the result is right. */
export const findProblem = (
  shape: Shape,
  value: unknown,
  { path = "", findWords = () => null }: Options = {},
): string | null => {
  if (shape.is === "literal") {
    if (Object.is(shape.value, value)) {
      return null;
    }

    return say(path, "Not this value");
  }

  if (shape.is === "value") {
    if (shape.fits(value)) {
      return null;
    }

    return say(path, findWords(shape.key, value) ?? "Not a right value");
  }

  if (shape.is === "link") {
    return null;
  }

  if (shape.is === "union") {
    const problems = shape.of.map((one) =>
      findProblem(one, value, { path, findWords }),
    );

    if (problems.includes(null)) {
      return null;
    }

    return problems.at(-1) ?? say(path, "Nothing can be here");
  }

  if (shape.is === "object" || shape.is === "list") {
    const parts = listParts(shape, value);

    if (parts === null) {
      return say(
        path,
        shape.is === "list"
          ? "Not a list of the right length"
          : "Not an object",
      );
    }

    const problem = findFirst(parts, { path, findWords });

    if (problem !== null) {
      return problem;
    }

    if (shape.fits === null || shape.fits(value)) {
      return null;
    }

    return say(path, "Breaks a rule of its own");
  }

  return assertUnreachable(shape);
};
