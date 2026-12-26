import type { Hint } from "@priemskiyyy/faux";
import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";
import { createNumber } from "src/utils/internal/createNumber";
import { createUuid } from "src/utils/internal/createUuid";
import { listTimes } from "src/utils/internal/listTimes";
import { listLanguages } from "src/utils/internal/listLanguages";
import { listZones } from "src/utils/internal/listZones";
import { START } from "src/utils/internal/START";
import { toDay } from "src/utils/internal/toDay";
import { writeText } from "src/utils/internal/writeText";

const LONG = "Donaudampfschifffahrtsgesellschaft ";
/** How long a text without an end is in `largest`. */
const LONGEST = 300;
/** A limit above this is there for safety, and not for a text that anybody writes. */
const ENOUGH = 100_000;
const MANY = 9999;

const toCode = (value: object) =>
  btoa(JSON.stringify(value)).replaceAll("=", "");

const createJwt = (algorithm: string, index: number) =>
  `${toCode({ typ: "JWT", alg: algorithm })}.${toCode({ sub: `${index}` })}.c2lnbmF0dXJl`;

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

const listMoments = (time: number) => {
  const moment = new Date(time).toISOString();

  return [
    moment,
    moment.slice(0, 10),
    `${moment.slice(0, 19)}Z`,
    moment.slice(0, 19),
    `${moment.slice(0, 16)}Z`,
    `${moment.slice(0, 23)}000Z`,
  ];
};

/** Later and earlier ones, for a rule such as "in the future". */
const findMoment = (seed: string, fits: (text: string) => boolean) => {
  const range = { low: -Infinity, high: Infinity };

  for (const time of listTimes({ number: createNumber(seed), ...range })) {
    const text = listMoments(time).find(fits);

    if (text !== undefined) {
      return text;
    }
  }

  return undefined;
};

/** Addresses for whoever wants a certain host, start or end. */
const listUrls = (
  { protocol, hostname, prefix, part, suffix }: Limits,
  { index, number }: Hint,
) => {
  const write = (pattern: RegExp | null, otherwise: string) => {
    if (pattern === null) {
      return otherwise;
    }

    const fits = () => true;

    return writeText(pattern, { number, least: 0, fits }) ?? otherwise;
  };

  const scheme = write(protocol, "https");
  const host = write(hostname, "example.test");

  return [
    `${scheme}://${host}/${part}${index}${suffix}`,
    `${scheme}://${part}/${index}${suffix}`,
    `${prefix}${host}/${part}${index}${suffix}`,
  ];
};

/** Formats that have no pattern that anybody can write. */
const listByFormat = (
  { format, algorithm }: Limits,
  text: string,
  index: number,
) => {
  if (format === "base64") {
    return [btoa(text)];
  }

  if (format === "jwt") {
    return [createJwt(algorithm ?? "HS256", index)];
  }

  if (format === "email") {
    return [`${index}@x.test`, `${index}@x.co`];
  }

  if (format === "emoji") {
    return ["\u{1F642}"];
  }

  return [];
};

/** What stands around a pattern that is only about the end of a text. */
const FRAMES = [
  () => "",
  (count: number) => `person${count}`,
  (count: number) => `https://example.test/${count}`,
];

const listFrames = ({ source }: RegExp) => {
  if (source.startsWith("^")) {
    return FRAMES.slice(0, 1);
  }

  return FRAMES;
};

/** One text with something for each pattern in it, for a password that needs a letter, a digit and a sign. */
const writeAll = (patterns: RegExp[], number: Hint["number"]) => {
  const parts = patterns.flatMap((pattern) => {
    if (pattern.source.startsWith("^")) {
      return [];
    }

    return [writeText(pattern, { number, least: 0, fits: () => true }) ?? ""];
  });

  return `${parts.join("")}person${number(1, MANY)}`;
};

/** Texts for a schema with these limits. The formats of Zod that nobody can read, such as a CUID, come from their pattern. */
export const createText = (
  limits: Limits,
  patterns: RegExp[],
  fits: (text: string) => boolean,
): Candidates => {
  const { least, most } = limits;

  const readable = (hint: Hint) => {
    const { name, owner, index } = hint;
    // An id is somebody's, and so is what is left of it where there is no place for all.
    const label = name === "id" ? owner : name;

    const urls = limits.format === "url" ? listUrls(limits, hint) : [];

    return [
      ...(limits.prefix === "" ? [] : urls),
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
      ...urls,
      createUuid(hint, 4),
      createUuid(hint, limits.version ?? 4),
      ...listMoments(START + toDay(index)),
      shorten(label, index, most ?? Infinity),
      label,
      `${index}`.padStart(least, "0"),
      ...listZones(index),
      ...listLanguages(index),
      ...listByFormat(limits, `${label} ${index}`, index),
      "",
    ];
  };

  const longest = Math.min(most ?? LONGEST, ENOUGH);

  return {
    readable,
    smallest: () => ["", "a".repeat(Math.max(1, least))],
    largest: () => {
      const words = LONG.repeat(Math.ceil(longest / LONG.length));

      return [words.slice(0, longest).trimEnd().padEnd(longest, "x")];
    },
    make: (seed) => {
      if (limits.format === "datetime" || limits.format === "date") {
        const moment = findMoment(seed, fits);

        if (moment !== undefined) {
          return moment;
        }
      }

      const number = createNumber(seed);
      const whole = writeAll(patterns, number);

      if (patterns.length > 1 && fits(whole)) {
        return whole;
      }

      const frames = patterns.flatMap((pattern) =>
        listFrames(pattern).map((frame) => ({ pattern, frame })),
      );

      for (const { pattern, frame } of frames) {
        const start = frame(number(1, MANY));

        const text = writeText(pattern, {
          number,
          least,
          fits: (one) => fits(`${start}${one}`),
        });

        if (text !== null) {
          return `${start}${text}`;
        }
      }

      return undefined;
    },
  };
};
