import { isIdName } from "src/utils/internal/isIdName";
import { toWords } from "src/utils/internal/toWords";

/** Whose a field says it is, in words: `mainAccountId` and `mainAccount` are both of a `main account`. */
export const toFieldWords = (field: string) => {
  const words = toWords(field);

  if (isIdName(field)) {
    return words.slice(0, -1);
  }

  return words;
};
