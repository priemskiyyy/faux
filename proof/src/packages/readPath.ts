import { Option } from "effect";
import { isRecord } from "src/packages/isRecord";

/** Everything that is at a path, with a `*` for each one of a list, a set or a map. Nothing where it is empty. */
export const readPath = (value: unknown, path: string[]): unknown[] => {
  const [step, ...rest] = path;

  if (value === undefined || value === null) {
    return [];
  }

  if (Option.isOption(value)) {
    return readPath(Option.getOrNull(value), path);
  }

  if (step === undefined) {
    return [value];
  }

  const isMany =
    Array.isArray(value) || value instanceof Set || value instanceof Map;

  if (step === "*" && isMany) {
    return [...value].flatMap((one: unknown) => readPath(one, rest));
  }

  if (isRecord(value)) {
    return readPath(value[step], rest);
  }

  return [];
};
