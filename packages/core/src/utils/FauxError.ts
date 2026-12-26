import type { FauxErrorOptions } from "src/types/FauxErrorOptions";

/**
 * Thrown for wrong use, and where no right value is possible, with a `code` to branch on. The message says what to do.
 *
 * @example
 * ```ts
 * if (error instanceof FauxError && error.code === "NO_VALUE") {
 *   console.log(error.message);
 * }
 * ```
 */
export class FauxError extends Error {
  override name = "FauxError";
  code;

  constructor({ code, message, ...options }: FauxErrorOptions) {
    super(message, options);

    this.code = code;
  }
}
