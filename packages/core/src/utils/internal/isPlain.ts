import type { PlainObject } from "src/types/internal/PlainObject";

/** An object that somebody could have written down, and no date, map or instance of a class. */
export const isPlain = (value: unknown): value is PlainObject => {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const prototype: unknown = Object.getPrototypeOf(value);

  return prototype === Object.prototype || prototype === null;
};
