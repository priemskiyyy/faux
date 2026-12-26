import type { Answer } from "src/types/internal/Answer";
import type { ZodSchema } from "src/types/internal/ZodSchema";
import { $ZodAsyncError, safeParse } from "zod/v4/core";
import type { $ZodIssue, $ZodType } from "zod/v4/core";

const MANY = 3;

const explain = (error: unknown) => {
  if (error instanceof $ZodAsyncError) {
    return "It has a rule or a transform that is async, and Faux does not wait for one";
  }

  if (error instanceof Error) {
    return error.message;
  }

  return typeof error;
};

const toWords = (issues: $ZodIssue[]) =>
  issues
    .slice(0, MANY)
    .map(({ path, message }) => {
      if (path.length === 0) {
        return message;
      }

      return `${path.join(".")}: ${message}`;
    })
    .join("; ");

/** Asks Zod. A rule that answers with a promise has no answer now, so the value counts as wrong. */
export const ask = (schema: ZodSchema, value: unknown): Answer => {
  try {
    const answer = safeParse<$ZodType>(schema, value);

    if (answer.success) {
      return { isRight: true, output: answer.data };
    }

    return {
      isRight: false,
      // Zod writes its words only when somebody reads them, and for most values nobody does.
      get problem() {
        return toWords(answer.error.issues);
      },
      isBroken: false,
    };
  } catch (error) {
    return { isRight: false, problem: explain(error), isBroken: true };
  }
};
