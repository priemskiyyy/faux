import { isList } from "src/utils/internal/isList";

const isObject = (value: unknown): value is object =>
  typeof value === "object" && value !== null;

/** What there is to compare inside of something. A `File` has nothing, so two of them are the same. */
const listParts = (value: object): unknown[] => {
  if (value instanceof Date) {
    return [value.getTime()];
  }

  if (value instanceof Set || value instanceof Map || isList(value)) {
    return [...value];
  }

  return Object.entries(value).flat();
};

/** Whether two values are the same to whoever reads them, also when each was made on its own. `around` is what is compared already, because some things hold themselves. */
export const isSame = (
  left: unknown,
  right: unknown,
  around: unknown[] = [],
): boolean => {
  if (typeof left === "function" && typeof right === "function") {
    return true;
  }

  if (!isObject(left) || !isObject(right)) {
    return Object.is(left, right);
  }

  if (left === right || around.includes(left)) {
    return true;
  }

  const [parts, others] = [listParts(left), listParts(right)];

  return (
    Object.getPrototypeOf(left) === Object.getPrototypeOf(right) &&
    parts.length === others.length &&
    parts.every((part, at) => isSame(part, others[at], [...around, left]))
  );
};
