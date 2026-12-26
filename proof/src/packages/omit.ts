import { isRecord } from "src/packages/isRecord";

export const omit = (value: unknown, names: string[]) =>
  Object.fromEntries(
    Object.entries(isRecord(value) ? value : {}).filter(
      ([name]) => !names.includes(name),
    ),
  );
