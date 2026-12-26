import { Faux } from "@priemskiyyy/faux";
import { Option } from "effect";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { isRecord } from "src/packages/isRecord";
import { omit } from "src/packages/omit";
import { pick } from "src/packages/pick";
import type { BuiltPackage } from "src/packages/types/BuiltPackage";
import type { KindPlan } from "src/packages/types/KindPlan";
import type { PackagePlan } from "src/packages/types/PackagePlan";
import { expect } from "vitest";

const makeAll = ({ kinds, ...options }: BuiltPackage, seed: number) => {
  const { make, made } = new Faux(options).scene({ seed });
  const fakes = kinds.map(({ schema }) => make(schema));

  return {
    fakes,
    rows: made.all().map(({ name, value }) => ({ name, value })),
  };
};

forEveryPackage("the same seed gives the same", ({ build, seed }) => {
  expect(makeAll(build(), seed)).toEqual(makeAll(build(), seed));
});

forEveryPackage("two scenes know nothing of each other", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const faux = new Faux(options);
  const [one, other] = [faux.scene({ seed }), faux.scene({ seed: seed + 1 })];

  const fakes = kinds.map(({ schema }) => {
    other.make(schema);

    return one.make(schema);
  });

  expect(fakes).toEqual(makeAll(build(), seed).fakes);
});

const change = (
  plan: PackagePlan,
  at: number,
  add: (kind: KindPlan) => KindPlan,
) => {
  const changed = at % plan.kinds.length;

  const kinds = plan.kinds.map((kind, index) => {
    if (index === changed) {
      return add(kind);
    }

    return kind;
  });

  return { changed, plan: { ...plan, kinds } };
};

/** The same without the added field, also where all of a row is part of another one. */
const forget = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(forget);
  }

  if (value instanceof Set) {
    return new Set([...value].map(forget));
  }

  if (value instanceof Map) {
    const pairs: [unknown, unknown][] = [...value];

    return new Map(pairs.map(([key, one]) => [key, forget(one)]));
  }

  if (Option.isOption(value)) {
    return Option.map(value, forget);
  }

  if (!isRecord(value) || value instanceof Date) {
    return value;
  }

  return Object.fromEntries(
    Object.entries(omit(value, ["added"])).map(([name, one]) => [
      name,
      forget(one),
    ]),
  );
};

forEveryPackage(
  "one more field changes nothing else",
  ({ plan, build, seed, added }) => {
    const more = change(plan, added.at, (kind) => ({
      ...kind,
      added: added.field,
    }));

    const before = makeAll(build(), seed);
    const after = makeAll(build(more.plan), seed);

    expect(forget(after)).toEqual(forget(before));
  },
);

forEveryPackage(
  "one more link changes only who comes after it",
  ({ plan, build, seed, added }) => {
    const more = change({ ...plan, isTree: true }, added.at, (kind) => ({
      ...kind,
      links: [...kind.links, added.link],
    }));

    const [before, after] = [
      build({ ...plan, isTree: true }),
      build(more.plan),
    ];

    const own = ["id", "status", ...(before.kinds[more.changed]?.own ?? [])];
    const [one, other] = [makeAll(before, seed), makeAll(after, seed)];

    expect(other.fakes.slice(0, more.changed)).toEqual(
      one.fakes.slice(0, more.changed),
    );

    expect(pick(other.fakes[more.changed], own)).toEqual(
      pick(one.fakes[more.changed], own),
    );
  },
);
