import { toWords } from "src/utils/internal/toWords";

/** Whether a field is called like an id: `id`, `customerId`, `customer_ids`, and not `paid`. */
export const isIdName = (name: string) => {
  const last = toWords(name).at(-1);

  return last === "id" || last === "ids";
};
