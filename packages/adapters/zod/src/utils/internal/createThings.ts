import type { Hint } from "@priemskiyyy/faux";
import type { Limits } from "src/types/internal/Limits";
import { START } from "src/utils/internal/START";
import { toDay } from "src/utils/internal/toDay";

const createFiles = ({ name, index }: Hint, { least, mimes }: Limits) => {
  // Not every place where JavaScript runs has files.
  if (typeof File === "undefined") {
    return [];
  }

  const [type = "text/plain"] = mimes;
  const text = `${name} ${index}`.padEnd(least, " ");

  // Without it, a file says when it was made.
  const options = { type, lastModified: START + toDay(index) };

  return [
    new File([text], `${name}-${index}`, options),
    new File(["a".repeat(least)], `${name}-${index}`, options),
  ];
};

/** One of each that a rule of the user may ask for, such as `z.instanceof(Date)` and `z.file()`. */
export const createThings = (hint: Hint, limits: Limits): unknown[] => {
  const { name, index, number } = hint;

  return [
    `${name} ${index}`,
    index,
    number(0, 1) === 1,
    new Date(START + toDay(index)),
    new Map(),
    new Set(),
    ...(typeof URL === "undefined"
      ? []
      : [new URL(`https://example.test/${index}`)]),
    ...createFiles(hint, limits),
    new Uint8Array([index % 256]),
    new Error(`${name} ${index}`),
    new RegExp(name),
    {},
    [],
    { note: name },
  ];
};
