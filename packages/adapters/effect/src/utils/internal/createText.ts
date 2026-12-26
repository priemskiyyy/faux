import type { Hint } from "@priemskiyyy/faux";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { createUuid } from "src/utils/internal/createUuid";
import { listTexts } from "src/utils/internal/listTexts";
import { listLanguages } from "src/utils/internal/listLanguages";
import { listZones } from "src/utils/internal/listZones";
import { START } from "src/utils/internal/START";
import { toDay } from "src/utils/internal/toDay";

const LONG = "Donaudampfschifffahrtsgesellschaft ";
/** How long a text without an end is in `largest`. */
const LONGEST = 300;
/** A limit above this is there for safety, and not for a text that anybody writes. */
const ENOUGH = 100_000;

/** The same again and again, for a text that has to be long. A short one would lose its number here. */
const listLong = (name: string, index: number, least: number) => {
  const text = `${name} ${index} `;
  const number = `${index}`;
  const rest = least - number.length;

  if (least < text.length) {
    return [];
  }

  return [
    text.repeat(Math.ceil(least / text.length)).slice(0, least),
    `${`${name}-`.repeat(Math.ceil(rest / name.length)).slice(0, rest)}${number}`,
  ];
};

/** As much of the name as there is place for, and all of the number, so that no two are the same. */
const shorten = (name: string, index: number, most: number) => {
  const number = `${index}`;
  const rest = Math.max(0, most - number.length);

  return `${name.slice(0, rest)}${number}`.slice(-most);
};

const listByName = ({ name, owner, index }: Hint) => {
  if (name === "id") {
    return [`${owner}-${index}`];
  }

  if (name === "name") {
    return [`${owner} ${index}`];
  }

  if (/e-?mail/i.test(name)) {
    return [`person${index}@example.test`];
  }

  if (/time_?zone$/i.test(name)) {
    return listZones(index);
  }

  if (/locale$/i.test(name)) {
    return listLanguages(index);
  }

  if (/url|link|website|href/i.test(name)) {
    return [`https://example.test/${index}`];
  }

  return [];
};

const listByRule = ({ prefix, part, suffix, least }: Limits, index: number) => {
  const known = prefix.length + part.length + suffix.length;

  if (known === 0) {
    return [];
  }

  const missing = Math.max(0, least - known);

  return [
    `${prefix}${part}${index}${suffix}`,
    `${prefix}${part}${`${index}`.padStart(missing, "0")}${suffix}`,
  ];
};

/** What stands around a pattern that is only about the end of a text. */
const FRAMES = ["", "person", "https://example.test/"];

const listByPattern = function* (limits: Limits, seed: string) {
  for (const pattern of limits.patterns) {
    for (const text of listTexts(pattern, limits, seed)) {
      yield* FRAMES.map((frame) => `${frame}${text}`);
    }
  }
};

export const createText = (
  limits: Limits,
  fits: (text: string) => boolean,
): Candidates => {
  const { least, most, version } = limits;

  return {
    readable: (hint) => {
      const { name, owner, index } = hint;
      const moment = new Date(START + toDay(index)).toISOString();
      // An id is somebody's, and so is what is left of it where there is no place for all.
      const label = name === "id" ? owner : name;

      return [
        ...listByRule(limits, index),
        ...listByName(hint),
        `${label} ${index}`,
        `${label} ${index}`.toLowerCase(),
        `${label} ${index}`.toUpperCase(),
        ...listLong(label, index, least),
        `${label}-${index}`,
        `${label}-${index}`.toLowerCase(),
        `${label}-${index}`.toUpperCase(),
        `${label}${index}@example.test`,
        `https://example.test/${label}/${index}`,
        createUuid(hint, version ?? 4),
        moment,
        moment.slice(0, 10),
        shorten(label, index, most ?? Infinity),
        label,
        `${index}`.padStart(least, "0"),
        ...listZones(index),
        ...listLanguages(index),
        "",
      ];
    },
    smallest: () => ["", "a".repeat(Math.max(1, least))],
    largest: () => {
      const longest = Math.min(most ?? LONGEST, ENOUGH);
      const words = LONG.repeat(Math.ceil(longest / LONG.length));

      return [words.slice(0, longest).trimEnd().padEnd(longest, "x")];
    },
    make: (seed) => {
      for (const text of listByPattern(limits, seed)) {
        if (fits(text)) {
          return text;
        }
      }

      return undefined;
    },
  };
};
