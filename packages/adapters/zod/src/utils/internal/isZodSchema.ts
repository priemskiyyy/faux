import type { ZodSchema } from "src/types/internal/ZodSchema";

/** Zod 4 marks all of its schemas with `_zod`, the classic ones and those of Zod Mini. */
export const isZodSchema = (value: unknown): value is ZodSchema =>
  typeof value === "object" &&
  value !== null &&
  "_zod" in value &&
  typeof value._zod === "object" &&
  value._zod !== null &&
  "def" in value._zod;
