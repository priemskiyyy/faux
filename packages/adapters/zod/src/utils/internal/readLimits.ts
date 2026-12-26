import type { Limits } from "src/types/internal/Limits";
import type { ZodSchema } from "src/types/internal/ZodSchema";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import type { $ZodChecks, $ZodStringFormatChecks } from "zod/v4/core";

type CheckDef = ($ZodChecks | $ZodStringFormatChecks)["_zod"]["def"];

const KNOWN = new Set([
  "less_than",
  "greater_than",
  "multiple_of",
  "number_format",
  "bigint_format",
  "max_size",
  "min_size",
  "size_equals",
  "max_length",
  "min_length",
  "length_equals",
  "string_format",
  "property",
  "mime_type",
  "overwrite",
]);

/** A rule of the user is a check too, and says nothing about itself. */
const isCheckDef = (def: object): def is CheckDef =>
  "check" in def && typeof def.check === "string" && KNOWN.has(def.check);

const NUMBERS = new Map([
  ["int32", { low: -2147483648, high: 2147483647 }],
  ["uint32", { low: 0, high: 4294967295 }],
  ["int64", { low: -9223372036854775808n, high: 9223372036854775807n }],
  ["uint64", { low: 0n, high: 18446744073709551615n }],
]);

/** What Zod calls a format, and what only says something about the letters. */
const RULES = new Set<string>([
  "regex",
  "lowercase",
  "uppercase",
  "includes",
  "starts_with",
  "ends_with",
]);

const isLonger = (text: string, other: string) => text.length > other.length;

const add = (limits: Limits, def: CheckDef) => {
  if (def.check === "less_than") {
    limits.highs.push({ value: def.value, isIncluded: def.inclusive });

    return;
  }

  if (def.check === "greater_than") {
    limits.lows.push({ value: def.value, isIncluded: def.inclusive });

    return;
  }

  if (def.check === "multiple_of") {
    limits.steps.push(def.value);

    return;
  }

  if (def.check === "number_format" || def.check === "bigint_format") {
    const range = NUMBERS.get(def.format);

    limits.format = def.format;

    if (range !== undefined) {
      limits.lows.push({ value: range.low, isIncluded: true });
      limits.highs.push({ value: range.high, isIncluded: true });
    }

    return;
  }

  if (def.check === "min_length" || def.check === "min_size") {
    limits.least = Math.max(limits.least, def.minimum);

    return;
  }

  if (def.check === "max_length" || def.check === "max_size") {
    limits.most = Math.min(limits.most ?? Infinity, def.maximum);

    return;
  }

  if (def.check === "length_equals" || def.check === "size_equals") {
    const size = def.check === "length_equals" ? def.length : def.size;

    limits.least = Math.max(limits.least, size);
    limits.most = Math.min(limits.most ?? Infinity, size);

    return;
  }

  if (def.check === "mime_type") {
    limits.mimes.push(...def.mime);

    return;
  }

  if (def.check === "overwrite") {
    limits.isRewritten = true;

    return;
  }

  if (def.check === "property") {
    return;
  }

  if (def.check === "string_format") {
    // `z.url().startsWith("https://")` is still a URL.
    if (limits.format === null || !RULES.has(def.format)) {
      limits.format = def.format;
    }

    // Of two starts, and of two ends, the longer one says more.
    if ("prefix" in def && isLonger(def.prefix, limits.prefix)) {
      limits.prefix = def.prefix;
    }

    if ("includes" in def && !limits.part.includes(def.includes)) {
      limits.part = `${limits.part}${def.includes}`;
    }

    if ("suffix" in def && isLonger(def.suffix, limits.suffix)) {
      limits.suffix = def.suffix;
    }

    if ("version" in def && typeof def.version === "string") {
      limits.version = Number.parseInt(def.version.slice(1), 10);
    }

    if ("protocol" in def && def.protocol instanceof RegExp) {
      limits.protocol = def.protocol;
    }

    if ("hostname" in def && def.hostname instanceof RegExp) {
      limits.hostname = def.hostname;
    }

    if ("alg" in def && typeof def.alg === "string") {
      limits.algorithm = def.alg;
    }

    if (def.pattern !== undefined) {
      limits.patterns.push(def.pattern);
    }

    return;
  }

  assertUnreachable(def);
};

/** Reads the checks of a schema, and nothing else. Zod also summed them up in `bag`, until some version emptied it. */
export const readLimits = ({ _zod: { def } }: ZodSchema) => {
  const limits: Limits = {
    lows: [],
    highs: [],
    steps: [],
    least: 0,
    most: null,
    format: null,
    patterns: [],
    prefix: "",
    part: "",
    suffix: "",
    protocol: null,
    hostname: null,
    version: null,
    mimes: [],
    algorithm: null,
    isRewritten: false,
  };

  // `z.email()` is a check itself.
  for (const one of [def, ...(def.checks ?? []).map(({ _zod }) => _zod.def)]) {
    if (isCheckDef(one)) {
      add(limits, one);
    }
  }

  return limits;
};
