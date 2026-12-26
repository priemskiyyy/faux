import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";

/** Whether everything that one of them says is true of the other one already. */
export const isPartOf = (part: unknown, whole: unknown): boolean => {
  if (Object.is(part, whole)) {
    return true;
  }

  if (isList(part)) {
    return (
      isList(whole) &&
      part.length === whole.length &&
      part.every((one, at) => isPartOf(one, whole[at]))
    );
  }

  if (part instanceof Date) {
    return whole instanceof Date && part.getTime() === whole.getTime();
  }

  return (
    isPlain(part) &&
    isPlain(whole) &&
    Object.entries(part).every(([name, value]) => isPartOf(value, whole[name]))
  );
};
