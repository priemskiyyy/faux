const PRIMITIVES = new Set(["string", "number", "bigint", "boolean"]);

/** Whether a value already is what a schema of this type gives out, and does not have to be turned into it. */
export const isOfType = (type: string, value: unknown) => {
  if (type === "date") {
    return value instanceof Date;
  }

  return !PRIMITIVES.has(type) || typeof value === type;
};
