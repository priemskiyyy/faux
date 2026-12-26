import { isPlain } from "src/utils/internal/isPlain";

export const getField = (value: unknown, name: string) => {
  if (!isPlain(value) || !Object.hasOwn(value, name)) {
    return undefined;
  }

  return value[name];
};
