/** Schemas of Effect are functions as well as objects. */
export const isObject = (value: unknown): value is Record<string, unknown> => {
  if (typeof value === "function") {
    return true;
  }

  return typeof value === "object" && value !== null;
};
