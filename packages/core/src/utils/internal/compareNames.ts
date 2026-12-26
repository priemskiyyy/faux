import { toFieldWords } from "src/utils/internal/toFieldWords";
import { toWords } from "src/utils/internal/toWords";

/** Which of two owners a field is rather named after: the one with more words, and then the one that is written the same. `mediaId` belongs to `media`, also where there is a `medium`. */
export const compareNames = (field: string, one: string, other: string) => {
  const [left, right] = [toWords(one), toWords(other)];

  if (left.length !== right.length) {
    return right.length - left.length;
  }

  const last = toFieldWords(field).at(-1);

  if (left.at(-1) === last) {
    return -1;
  }

  if (right.at(-1) === last) {
    return 1;
  }

  return other.length - one.length;
};
