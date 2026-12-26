import type { SchemaAST } from "effect";
import type { Limits } from "src/types/internal/Limits";
import { isObject } from "src/utils/internal/isObject";

type Check = NonNullable<SchemaAST.AST["checks"]>[number];
type Checks = SchemaAST.AST["checks"];
type Bound = number | bigint | Date;

/** Letters that stand for themselves, after the start. */
const PREFIX = /^\^((?:[\w@#:/ -]|\\[-./])+)$/;
const FORMAT = /\/is(UUID|ULID)$/;

const isBound = (value: unknown): value is Bound =>
  typeof value === "number" ||
  typeof value === "bigint" ||
  value instanceof Date;

const isNumber = (value: unknown) => typeof value === "number";

const isNarrower = (low: Bound | null, high: Bound | null) =>
  low === null || high === null || low <= high;

const listChecks = (checks: Checks): Check[] => [...(checks ?? [])];

const listFound = (checks: Checks): Record<string, unknown>[] =>
  listChecks(checks).flatMap((check) => {
    const found = [check.annotations?.["arbitraryConstraint"]].filter(isObject);
    const inner = check._tag === "FilterGroup" ? listFound(check.checks) : [];

    return [...inner, ...found];
  });

type Said = { id: string; payload: Record<string, unknown> };

const listSaid = (checks: Checks): Said[] =>
  listChecks(checks).flatMap((check) => {
    const said = check.annotations?.["representation"];
    const inner = check._tag === "FilterGroup" ? listSaid(check.checks) : [];

    if (!isObject(said) || typeof said["id"] !== "string") {
      return inner;
    }

    const { id, payload } = said;

    return [...inner, { id, payload: isObject(payload) ? payload : {} }];
  });

const findSaid = <Value>(
  said: Said[],
  name: string,
  is: (value: unknown) => value is Value,
) =>
  said.flatMap(({ payload }) => {
    const value = payload[name];

    if (is(value)) {
      return [value];
    }

    return [];
  });

const isText = (value: unknown) => typeof value === "string";

/** Of two starts the longer one says more. */
const findLongest = (texts: string[]) =>
  texts.reduce((most, one) => {
    if (one.length > most.length) {
      return one;
    }

    return most;
  }, "");

const listPatterns = (said: Said[]) =>
  said.flatMap(({ id, payload: { source, flags } }) => {
    if (!id.endsWith("/isPattern") || typeof source !== "string") {
      return [];
    }

    return [new RegExp(source, typeof flags === "string" ? flags : "")];
  });

const listPrefixes = (patterns: unknown) => {
  if (!Array.isArray(patterns)) {
    return [];
  }

  return patterns.filter(isObject).flatMap(({ source }) => {
    const prefix = PREFIX.exec(String(source))?.[1];

    if (prefix === undefined) {
      return [];
    }

    return [prefix.replace(/\\/g, "")];
  });
};

/** Reads what the checks of a schema say. The narrowest of them counts. */
export const readLimits = ({ checks }: SchemaAST.AST) => {
  const said = listSaid(checks);

  const format = said
    .map(({ id }) => FORMAT.exec(id)?.[1]?.toLowerCase())
    .find((one) => one !== undefined);

  const prefixes = listFound(checks).flatMap((one) =>
    listPrefixes(one["patterns"]),
  );

  const limits: Limits = {
    low: null,
    high: null,
    isAbove: false,
    isBelow: false,
    steps: findSaid(said, "divisor", isNumber),
    least: 0,
    most: null,
    format: format ?? null,
    version: findSaid(said, "version", isNumber)[0] ?? null,
    prefix: findLongest(prefixes),
    part: findSaid(said, "includes", isText).join(""),
    suffix: findLongest(findSaid(said, "endsWith", isText)),
    patterns: listPatterns(said),
  };

  for (const found of listFound(checks)) {
    const { minimum, maximum, minLength, maxLength, minSize, maxSize } = found;
    const { minProperties } = found;

    if (isBound(minimum) && isNarrower(limits.low, minimum)) {
      limits.low = minimum;
      limits.isAbove = found["exclusiveMinimum"] === true;
    }

    if (isBound(maximum) && isNarrower(maximum, limits.high)) {
      limits.high = maximum;
      limits.isBelow = found["exclusiveMaximum"] === true;
    }

    const mosts = [limits.most, maxLength, maxSize].filter(isNumber);

    limits.least = Math.max(
      limits.least,
      ...[minLength, minSize, minProperties].filter(isNumber),
    );

    limits.most = mosts.length === 0 ? null : Math.min(...mosts);
  }

  return limits;
};
