import { Faux } from "@priemskiyyy/faux";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { omit } from "src/packages/omit";
import { pick } from "src/packages/pick";
import { readPath } from "src/packages/readPath";
import type { Ref } from "src/packages/types/Ref";
import { expect } from "vitest";

forEveryPackage("what you say is there", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const faux = new Faux(options);

  for (const { schema, own, more } of kinds) {
    const other = faux.scene({ seed: seed + 7 }).make(schema);

    for (const names of [own.slice(0, 1), own]) {
      const said = { ...pick(other, names), ...more };
      const { make } = faux.scene({ seed });

      expect(make(schema, said)).toMatchObject(said);
      expect(make.smallest(schema, said)).toMatchObject(said);
      expect(make.largest(schema, said)).toMatchObject(said);
    }
  }
});

forEveryPackage("a function is asked once", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const faux = new Faux(options);

  for (const { schema, own, more } of kinds) {
    const other = faux.scene({ seed: seed + 7 }).make(schema);
    const said = { ...pick(other, own.slice(0, 1)), ...more };
    const { make, made } = faux.scene({ seed });
    const shown: unknown[] = [];

    const one = make(schema, (value) => {
      shown.push(readPath(value, ["id"])[0]);

      return said;
    });

    expect(shown).toEqual(readPath(one, ["id"]));
    expect(one).toMatchObject(said);
    expect(made(schema)).toContainEqual(one);
  }
});

forEveryPackage(
  "the same one, a moment later, is the same but for what you say",
  ({ build, seed }) => {
    const { kinds, isTree, ...options } = build();
    const faux = new Faux(options);

    for (const { schema, more, ...kind } of kinds) {
      const { name, own, refs, isRight, canBeShown } = kind;
      const { make, made } = faux.scene({ seed });
      const other = faux.scene({ seed: seed + 7 }).make(schema);

      const said = { ...pick(other, own.slice(0, 1)), ...more };

      const first = make(schema);
      const count = made.all().length;
      const later = make(schema, first, said);

      expect(isRight(later)).toBe(true);
      expect(later).toMatchObject(said);

      // In a circle, what others say of this one is about the later one, too. They are the same others.
      const others = isTree ? [] : refs.map(({ path }) => path[0] ?? "");
      const moved = [...Object.keys(said), ...others];

      expect(omit(later, moved)).toEqual(omit(first, moved));

      const [id] = readPath(later, ["id"]);

      // What was said may be something that a part of the same one cannot say, and then it is a part of somebody else.
      const isMoved = ({ path, to }: Ref) =>
        to === name && path.at(-1) === "id" && !canBeShown(later);

      for (const { path } of refs.filter(isMoved)) {
        expect(readPath(later, path)).not.toContain(id);
      }

      for (const { path } of refs.filter((ref) => !isMoved(ref))) {
        expect(readPath(later, path)).toEqual(readPath(first, path));
      }

      const ownParts = refs
        .filter(({ path, to }) => to === name && path.at(-1) === "id")
        .flatMap(({ path }) => readPath(later, path.slice(0, -1)))
        .filter((part) => readPath(part, ["id"])[0] === id);

      // A part has only its own fields, also where the row is open.
      for (const part of ownParts) {
        expect(part).toMatchObject(pick(said, own.slice(0, 1)));
      }

      // Somebody new brings those whom they need.
      if (!refs.some(isMoved)) {
        expect(made.all()).toHaveLength(count);
      }

      expect(made(schema)).toContainEqual(later);
    }
  },
);
