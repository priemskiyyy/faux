import { createNumber } from "src/utils/internal/createNumber";
import { writeText } from "src/utils/internal/writeText";
import { describe, expect, test } from "vitest";

const write = (pattern: RegExp, least = 0) =>
  Array.from({ length: 60 }, (_, seed) =>
    writeText(pattern, {
      number: createNumber(`${seed}`),
      least,
      fits: (text) => text.length >= least,
    }),
  );

const getLengths = (pattern: RegExp) =>
  [...new Set(write(pattern).map((text) => text?.length ?? -1))].sort(
    (a, b) => a - b,
  );

/** Written as texts, because nobody would write some of them on purpose. */
const toPatterns = (...sources: string[]) =>
  sources.map((source) => new RegExp(source));

const patterns = toPatterns(
  String.raw`^[^a-z ]{5}$`,
  String.raw`^\d{3,}$`,
  String.raw`^(?:ab|cd)+\.x?$`,
  String.raw`^[\w.-]+@[a-z]+\.(com|org)$`,
  String.raw`^(?=.*\d)[a-z\d]{8}$`,
  String.raw`^(?!ab)[a-c]{2}$`,
  String.raw`^(?<!x)y(?<=y)$`,
  String.raw`^\x41\u0042$`,
  String.raw`^v(?<major>\d+)\.\d+$`,
  String.raw`^\D\W\S\s$`,
  String.raw`^a\tb\nc\rd$`,
  String.raw`^\bword\b$`,
  String.raw`^[\]\\^-]{4}$`,
  String.raw`^[\d-f]{4}$`,
  String.raw`^[a-]{4}$`,
  String.raw`^a+?b*?$`,
  String.raw`^a|b$`,
  String.raw`^(?:)$`,
  String.raw`^.$`,
  String.raw`^\f\v\0\cA$`,
  String.raw`^[\b]$`,
  String.raw`^(?<$one>a)$`,
);

describe("a text follows its pattern", () => {
  for (const pattern of [
    ...patterns,
    /^#(?:[0-9a-f]{3}){1,2}$/i,
    /^\u{1F642}\u{41}$/u,
    // One of these remembers where it stopped.
    /^\d{4}$/g,
    /^\d{4}$/y,
  ]) {
    test(`${pattern}`, () => {
      const alone = new RegExp(
        pattern.source,
        pattern.flags.replace(/[gy]/, ""),
      );

      for (const text of write(pattern)) {
        expect(text).toMatch(alone);
      }
    });
  }
});

describe("and uses all of it", () => {
  test("every sign of a set, also of one that says what not", () => {
    expect(new Set(write(/^[A-E]$/))).toEqual(
      new Set(["A", "B", "C", "D", "E"]),
    );

    expect(new Set(write(/^[^a-z]$/)).size).toBeGreaterThan(20);
    expect(new Set(write(/^\w$/)).size).toBeGreaterThan(20);
    expect(new Set(write(/^.$/)).size).toBeGreaterThan(15);
  });

  test("every way of a group", () => {
    expect(new Set(write(/^(?:ab|cd|ef)$/))).toEqual(
      new Set(["ab", "cd", "ef"]),
    );
  });

  test("every length", () => {
    expect(getLengths(/^a{2,4}$/)).toEqual([2, 3, 4]);
    expect(getLengths(/^a{3}$/)).toEqual([3]);
    expect(getLengths(/^a?$/)).toEqual([0, 1]);
    expect(getLengths(/^a*$/)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(getLengths(/^a+$/)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect(getLengths(/^a{2,}$/)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  test("a length that somebody asks for, where the pattern sets none", () => {
    for (const text of write(/^[A-Z]+$/, 40)) {
      expect(text?.length).toBeGreaterThanOrEqual(40);
    }
  });
});

test("a long one, also where a group is there many times", () => {
  const text = writeText(/^[a-z]+(?:-[a-z]+)*$/, {
    number: createNumber("1"),
    least: 1000,
    fits: ({ length }) => length >= 1000 && length <= 1100,
  });

  const parts = writeText(/^(?:[a-z]+-)+$/, {
    number: createNumber("1"),
    least: 1000,
    fits: ({ length }) => length >= 1000,
  });

  const one = writeText(/^([a-z]+)$/, {
    number: createNumber("1"),
    least: 1000,
    fits: ({ length }) => length >= 1000,
  });

  expect(text).toMatch(/^[a-z-]{1000,1100}$/);
  expect(parts).toMatch(/^[a-z-]{1000,}$/);
  expect(one).toMatch(/^[a-z]{1000,}$/);
});

describe("nobody can write", () => {
  for (const pattern of [
    /^(a)\1$/,
    /^(?<one>a)\k<one>$/,
    /^\p{L}+$/u,
    /^\P{L}+$/u,
    // Nothing is this.
    ...toPatterns(String.raw`^a(?=b)$`),
  ]) {
    test(`${pattern}`, () => {
      expect(write(pattern)[0]).toBeNull();
    });
  }

  test("one that the schema refuses anyway", () => {
    const text = writeText(/^a$/, {
      number: createNumber("1"),
      least: 0,
      fits: () => false,
    });

    expect(text).toBeNull();
  });
});

test("a mistake in the schema itself is not hidden", () => {
  const run = () =>
    writeText(/^a$/, {
      number: createNumber("1"),
      least: 0,
      fits: () => {
        throw new TypeError("a rule of the user");
      },
    });

  expect(run).toThrow("a rule of the user");
});
