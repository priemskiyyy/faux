import { Faux } from "@priemskiyyy/faux";
import { Option } from "effect";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { isRecord } from "src/packages/isRecord";
import { omit } from "src/packages/omit";
import { expect } from "vitest";

/** So many that chance alone is no reason. It ends with the first one, which is one of the first few. */
const MANY = Array.from({ length: 300 }, (_, seed) => seed);

const isAbsent = (one: unknown, name: string) => {
  if (!isRecord(one)) {
    return false;
  }

  const value = one[name];

  if (Option.isOption(value)) {
    return Option.isNone(value);
  }

  return value === undefined || value === null;
};

forEveryPackage(
  "what may be absent is absent in the smallest one, and sometimes in the usual one",
  ({ plan, build, seed }) => {
    const { kinds, ...options } = build(plan);
    const faux = new Faux(options);

    for (const { schema, isRight } of kinds) {
      const smallest = faux.scene({ seed }).make.smallest(schema);

      if (!isRecord(smallest)) {
        continue;
      }

      const mayMiss = (name: string) => {
        if (Option.isOption(smallest[name])) {
          return true;
        }

        const without = omit(smallest, [name]);

        return isRight(without) || isRight({ ...without, [name]: null });
      };

      for (const name of Object.keys(smallest)) {
        const part = name.replace(/Id$/, "");

        // Next to somebody who is always there, an id says who.
        const isFollowing = part !== name && part in smallest && !mayMiss(part);

        if (isFollowing || !mayMiss(name)) {
          continue;
        }

        const isSometimesAbsent = MANY.some((one) =>
          isAbsent(faux.scene({ seed: seed + one }).make(schema), name),
        );

        expect(isSometimesAbsent, `${name} in the usual`).toBe(true);

        // In a circle, whoever is needed on the way shows this one, too, and is a usual one.
        if (plan.isTree) {
          expect(isAbsent(smallest, name), `${name} in the smallest`).toBe(
            true,
          );
        }
      }
    }
  },
);
