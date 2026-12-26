import { Faux } from "@priemskiyyy/faux";
import { Option } from "effect";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { isRecord } from "src/packages/isRecord";
import { pick } from "src/packages/pick";
import { readPath } from "src/packages/readPath";
import type { BuiltKind } from "src/packages/types/BuiltKind";
import type { KindPlan } from "src/packages/types/KindPlan";
import type { LinkPlan } from "src/packages/types/LinkPlan";
import { expect } from "vitest";

const IDS: LinkPlan["as"][] = ["optional id", "nullable id", "maybe id"];
const PARTS: LinkPlan["as"][] = ["row", "nullable part", "maybe part"];

/** Next to each link one more with the same name: `customerId` and `customer`. Where one of them may be nobody, the other one may be, too. */
const addBonds = (kind: KindPlan): KindPlan => ({
  ...kind,
  links: kind.links.flatMap((link, at) => {
    const isId = IDS.includes(link.as);
    const other = at % 2 === 0 ? "nullable" : "maybe";

    if (isId) {
      return [link, { ...link, as: `${other} part` satisfies LinkPlan["as"] }];
    }

    if (link.as === "nullable part" || link.as === "maybe part") {
      return [link, { ...link, as: `${other} id` satisfies LinkPlan["as"] }];
    }

    return [
      { ...link, as: "id" },
      { ...link, as: PARTS.includes(link.as) ? link.as : "part" },
    ];
  }),
});

const listBonds = ({ refs }: BuiltKind) =>
  refs.flatMap(({ path: [name = "", ...rest], to }) => {
    if (rest.length === 0) {
      return [];
    }

    return [{ id: `${name}Id`, part: name, to }];
  });

/** What stands there, said the way that the field takes it. */
const say = (one: unknown, name: string, value: unknown) => {
  if (isRecord(one) && Option.isOption(one[name])) {
    return { [name]: Option.fromNullishOr(value) };
  }

  return { [name]: value };
};

forEveryPackage(
  "an id and the part next to it that is named alike are the same one",
  ({ plan, build, seed }) => {
    const { kinds, ...options } = build({
      ...plan,
      kinds: plan.kinds.map(addBonds),
    });

    const faux = new Faux(options);

    for (const kind of kinds) {
      const { schema } = kind;
      const { make } = faux.scene({ seed });
      const first = make(schema);

      for (const { id, part, to } of listBonds(kind)) {
        const target = kinds.find(({ name }) => name === to) ?? kind;
        const [who] = readPath(make(target.schema), ["id"]);

        const byId = say(first, id, who);
        const byPart = say(first, part, { id: who });
        const taken = make(schema, first, byId);
        const given = make(schema, first, byPart);

        const somebody = {
          "with an id": make(schema, byId),
          "with a part": make(schema, byPart),
          "later with an id": taken,
          "later with a part": given,
        };

        const isPossible = (said: Record<string, unknown>) =>
          kind.isRight({ ...pick(taken, Object.keys(taken ?? {})), ...said });

        const nobody = Object.fromEntries(
          [id, part].flatMap((name) => {
            const said = say(taken, name, null);

            if (!isPossible(said)) {
              return [];
            }

            return [
              [`no ${name}`, make(schema, said)],
              [`later no ${name}`, make(schema, taken, said)],
              [`later no ${name}, after a part`, make(schema, given, said)],
            ];
          }),
        );

        const changed = faux.scene({ seed });
        const before = changed.make(schema);
        const other = faux.scene({ seed: seed + 7 }).make(target.schema);

        // What is said now may be nothing that the part can say, and then it is somebody else, in both.
        for (const row of changed.made(target.schema)) {
          changed.make(target.schema, row, pick(other, target.own.slice(0, 1)));
        }

        const all = {
          usual: first,
          smallest: make.smallest(schema),
          largest: make.largest(schema),
          ...somebody,
          ...nobody,
          "everybody else changed": changed.make(schema, before),
        };

        for (const [how, one] of Object.entries(all)) {
          // One that is left out says nothing.
          if (isRecord(one) && id in one) {
            expect(readPath(one, [id]), how).toEqual(
              readPath(one, [part, "id"]),
            );
          }
        }

        for (const [how, one] of Object.entries(somebody)) {
          expect(readPath(one, [part, "id"]), how).toEqual([who]);
        }

        for (const [how, one] of Object.entries(nobody)) {
          expect(readPath(one, [part, "id"]), how).toEqual([]);
        }
      }
    }
  },
);
