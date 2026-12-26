import type { Place } from "src/types/internal/Place";

export const getLastName = ({ names }: Place) => names.at(-1) ?? "";
