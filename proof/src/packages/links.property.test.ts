import type { Row } from "@priemskiyyy/faux";
import { Faux } from "@priemskiyyy/faux";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { isRecord } from "src/packages/isRecord";
import { pick } from "src/packages/pick";
import { readPath } from "src/packages/readPath";
import type { BuiltKind } from "src/packages/types/BuiltKind";
import { expect } from "vitest";

const toRecord = (value: unknown) => {
  if (!isRecord(value)) {
    throw new TypeError("This is no part of anybody.");
  }

  return value;
};

const toWho = (name: string, id: unknown) => `${name} ${String(id)}`;

const listWho = (rows: Row[]) =>
  rows.map(({ name, value }) => toWho(name, readPath(value, ["id"])[0]));

const listLinks = (kinds: BuiltKind[], { name, value }: Row) => {
  const refs = kinds.find((one) => one.name === name)?.refs ?? [];

  return refs.flatMap(({ path, to }) =>
    readPath(value, path).map((id) => toWho(to, id)),
  );
};

/** Looked up and not compared one by one, because one package can have thousands of them. */
const omitAll = (names: string[], known: Set<string>) =>
  names.filter((name) => !known.has(name));

forEveryPackage("every id leads to somebody", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const { make, made } = new Faux(options).scene({ seed });

  // After each of them, because the next one may bring who was missing.
  for (const one of [make, make.smallest, make.largest]) {
    for (const { schema } of kinds) {
      one(schema);

      const rows = made.all();
      const needed = rows.flatMap((row) => listLinks(kinds, row));

      expect(omitAll(needed, new Set(listWho(rows)))).toEqual([]);
    }
  }
});

forEveryPackage("nobody is there twice", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const { make, made } = new Faux(options).scene({ seed });

  for (const { schema } of kinds) {
    make.many(schema, 3);
  }

  const everybody = listWho(made.all());

  expect(new Set(everybody).size).toBe(everybody.length);
  expect(everybody.length).toBeGreaterThanOrEqual(kinds.length * 3);
});

forEveryPackage(
  "without a circle, whoever is needed comes first",
  ({ plan, build, seed }) => {
    const { kinds, ...options } = build({ ...plan, isTree: true });
    const { make, made } = new Faux(options).scene({ seed });

    for (const { schema } of [...kinds].reverse()) {
      make(schema);
    }

    const before = new Set<string>();

    for (const row of made.all()) {
      expect(omitAll(listLinks(kinds, row), before)).toEqual([]);

      before.add(listWho([row])[0] ?? "");
    }
  },
);

forEveryPackage(
  "a part that is all of somebody is the same as their row",
  ({ build, seed }) => {
    const { kinds, ...options } = build();
    const { make, made } = new Faux(options).scene({ seed });

    for (const { schema, refs } of kinds) {
      const one = make(schema);
      const whole = refs.filter(({ isRow }) => isRow);

      for (const { path, to } of whole) {
        const [part] = readPath(one, path.slice(0, -1));
        const kind = kinds.find(({ name }) => name === to);
        const rows = kind === undefined ? [] : made(kind.schema);

        expect(rows).toContainEqual(part);
      }
    }
  },
);

forEveryPackage(
  "also when everybody else has changed since",
  ({ build, seed }) => {
    const { kinds, ...options } = build();
    const faux = new Faux(options);

    for (const { schema, refs, name } of kinds) {
      const { make, made } = faux.scene({ seed });
      const other = faux.scene({ seed: seed + 7 });
      const first = make(schema);

      const others = kinds.filter((one) => one.name !== name);

      // Whoever is needed changes last, so whoever shows them does not know it yet.
      const changes = others.reverse().map((kind) => {
        const one = other.make(kind.schema);
        const said = { ...pick(one, kind.own.slice(0, 1)), ...kind.more };
        const rows = made(kind.schema);

        for (const row of rows) {
          make(kind.schema, row, said);
        }

        return { kind, said, count: rows.length };
      });

      const later = make(schema, first);

      for (const { kind, said, count } of changes) {
        for (const row of made(kind.schema).slice(0, count)) {
          expect(row).toMatchObject(said);
        }
      }

      for (const { path, to } of refs.filter(({ isRow }) => isRow)) {
        const parts = readPath(later, path.slice(0, -1));
        const kind = kinds.find((one) => one.name === to);
        const rows = kind === undefined ? [] : made(kind.schema);

        expect(rows).toEqual(expect.arrayContaining(parts));
      }
    }
  },
);

forEveryPackage(
  "what a part says of somebody is true of them",
  ({ build, seed }) => {
    const { kinds, ...options } = build();
    const faux = new Faux(options);

    for (const { schema } of kinds) {
      const { make, made } = faux.scene({ seed });

      make(schema);

      const rows = made.all();

      const parts = rows.flatMap(({ name, value }) =>
        (kinds.find((one) => one.name === name)?.refs ?? [])
          .filter(({ path }) => path.at(-1) === "id")
          .flatMap(({ path, to }) =>
            readPath(value, path.slice(0, -1)).map((part) => ({ part, to })),
          ),
      );

      for (const { part, to } of parts) {
        const others = rows.filter(({ name }) => name === to);

        expect(others.map(({ value }) => value)).toContainEqual(
          expect.objectContaining(toRecord(part)),
        );
      }
    }
  },
);

forEveryPackage("whoever stands at an id has it", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const { make } = new Faux(options).scene({ seed });

  for (const { schema, refs } of kinds) {
    const values = [make(schema), make.smallest(schema), make.largest(schema)];
    const maps = refs.filter(({ path }) => path[2] === "1");

    const pairs = maps.flatMap(({ path }) =>
      values.flatMap((value) => readPath(value, path.slice(0, 2))),
    );

    expect(pairs.flatMap((pair) => readPath(pair, ["0"]))).toEqual(
      pairs.flatMap((pair) => readPath(pair, ["1", "id"])),
    );
  }
});

forEveryPackage("explain says what then happens", ({ build }) => {
  const { kinds, ...options } = build();
  const faux = new Faux(options);

  for (const { schema, refs } of kinds) {
    const said = faux.explain(schema).map(({ field, to }) => `${field} ${to}`);

    expect(said).toEqual(
      expect.arrayContaining(refs.map(({ field, to }) => `${field} ${to}`)),
    );
  }
});
