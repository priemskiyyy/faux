import type { Place } from "src/types/internal/Place";
import { toFieldWords } from "src/utils/internal/toFieldWords";

/** The same for two fields next to each other that say whose the same thing is, such as `customerId` and `customer`. The `id` in a customer has no other word, and is always the one of whoever stands there. */
export const toBond = ({ names, spots }: Place) => {
  const words = names.map((name) => toFieldWords(name).join(" ") || name);

  return `${words.join(".")}/${spots.join(".")}`;
};
