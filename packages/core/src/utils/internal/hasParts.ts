import type { PlainObject } from "src/types/internal/PlainObject";
import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";

export const hasParts = (value: unknown): value is PlainObject | unknown[] =>
  isPlain(value) || isList(value);
