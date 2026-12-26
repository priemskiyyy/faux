import { Schema } from "effect";
import { findHolder } from "src/utils/internal/findHolder";
import { NONE } from "src/utils/internal/NONE";
import { RECORD } from "src/utils/internal/RECORD";
import { describe, expect, test } from "vitest";

const { String: Text } = Schema;

const PAIRS = [
  ["a", 1],
  ["b", 2],
];

const toWrap = ({ ast }: Schema.Top) => findHolder(ast)?.wrap;

describe("what is made from a list gives that list back", () => {
  test.each([
    { kind: "set", wrap: toWrap(Schema.ReadonlySet(Text)), items: ["a", "b"] },
    { kind: "map", wrap: toWrap(Schema.ReadonlyMap(Text, Text)), items: PAIRS },
    { kind: "hash set", wrap: toWrap(Schema.HashSet(Text)), items: ["a"] },
    {
      kind: "hash map",
      wrap: toWrap(Schema.HashMap(Text, Text)),
      items: PAIRS,
    },
    { kind: "chunk", wrap: toWrap(Schema.Chunk(Text)), items: ["a", "b"] },
    { kind: "some", wrap: toWrap(Schema.Option(Text)), items: ["a"] },
    { kind: "redacted", wrap: toWrap(Schema.Redacted(Text)), items: ["a"] },
    { kind: "none", wrap: NONE, items: [] },
    { kind: "record", wrap: RECORD, items: PAIRS },
  ])("$kind", ({ kind, wrap, items }) => {
    const real = wrap?.close(items);

    expect(wrap?.kind).toBe(kind);
    expect(real).not.toEqual(items);
    expect(wrap?.open(real)).toEqual(items);
    expect(wrap?.open("something else")).toBeNull();
  });
});

test("nobody else has a holder", () => {
  expect(findHolder(Schema.Date.ast)).toBeNull();
  expect(findHolder(Text.ast)).toBeNull();
});
