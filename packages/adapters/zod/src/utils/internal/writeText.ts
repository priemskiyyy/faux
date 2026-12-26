import type { NumberOf } from "src/types/internal/NumberOf";
import { PatternWriter } from "src/utils/internal/PatternWriter";

/** A pattern that looks ahead is not met at the first try. */
const TRIES = 200;
const MORE = 8;

/** Which part of a pattern is there for a text that has to be long: the letters, a group of them, or the letters in a group. All of them at once would be far too long. */
const listLengths = ({ source }: RegExp, least: number) => {
  const short = { signs: MORE + least, groups: MORE, inner: MORE };

  if (least === 0 || !/[*+,]/.test(source)) {
    return [short];
  }

  return [
    short,
    { ...short, groups: MORE + least },
    { ...short, inner: MORE + least },
  ];
};

type Options = {
  number: NumberOf;
  /** How long the text has to be at least. */
  least: number;
  /** What else has to be true of the text, such as its length. */
  fits: (text: string) => boolean;
};

/** A text that follows a pattern, or `null` for a pattern that nobody can write. */
export const writeText = (
  pattern: RegExp,
  { number, least, fits }: Options,
) => {
  try {
    // Without `g` and `y`, because with them a pattern remembers where it was.
    const test = new RegExp(pattern.source, pattern.flags.replace(/[gy]/g, ""));

    const seen = new Set<string>();

    const writers = listLengths(pattern, least).map((lengths) =>
      new PatternWriter(pattern.source, lengths).read(),
    );

    for (let turn = 0; turn < TRIES * writers.length; turn += 1) {
      const text = writers[Math.floor(turn / TRIES)]?.(number) ?? "";

      if (!seen.has(text) && test.test(text) && fits(text)) {
        return text;
      }

      seen.add(text);
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }
  }

  return null;
};
