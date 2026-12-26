import { toFieldWords } from "src/utils/internal/toFieldWords";
import { toWords } from "src/utils/internal/toWords";

/** The two that no ending explains. */
const PLURALS = new Map([
  ["child", "children"],
  ["person", "people"],
]);

/** How a word ends, and how several of them do. One that ends differently stays as it is. */
const ENDINGS: [RegExp, string][] = [
  [/$/, "s"],
  [/$/, "es"],
  [/y$/, "ies"],
  [/is$/, "es"],
  [/fe?$/, "ves"],
  [/[ei]x$/, "ices"],
  [/man$/, "men"],
  [/(?:um|on)$/, "a"],
  [/z$/, "zzes"],
];

const listForms = (word: string) => [
  word,
  PLURALS.get(word) ?? word,
  ...ENDINGS.map(([end, plural]) => word.replace(end, plural)),
];

/** Whether a field says whose it is: `accountId`, `mainAccountId`, `accounts` and `account` all belong to `account`, and `companies` belong to `company`. */
export const isNamedAfter = (field: string, owner: string) => {
  const words = toFieldWords(field);
  const wanted = toWords(owner);
  const end = words.slice(-wanted.length);

  if (end.length < wanted.length) {
    return false;
  }

  return wanted.every((word, at) => {
    if (at < wanted.length - 1) {
      return end[at] === word;
    }

    return listForms(word).includes(end[at] ?? "");
  });
};
