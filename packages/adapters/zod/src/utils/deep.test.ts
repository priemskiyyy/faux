import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

type Tree = { name: string; inside: Record<string, Tree> };
type Circle = { name: string; friends: Map<string, Circle> };

const Folder: z.ZodType<Tree> = z.lazy(() =>
  z.object({ name: z.string(), inside: z.record(z.string(), Folder) }),
);

const Person: z.ZodType<Circle> = z.lazy(() =>
  z.object({ name: z.string(), friends: z.map(z.string(), Person) }),
);

const isFull = (value: object) => Object.keys(value).length > 0;

/** What holds itself through something that is made as a whole. */
const endless = {
  json: z.json(),
  "a record of json": z.record(z.string(), z.json()),
  "a record of json with something in it": z
    .record(z.string(), z.json())
    .refine(isFull),
  "a record of itself": Folder,
  "a map of itself": Person,
  "a set of records of json": z.set(z.record(z.string(), z.json())).min(1),
  "json that was changed": z.json().transform((value) => ({ value })),
};

describe("ends", () => {
  for (const [name, it] of Object.entries(endless)) {
    test(name, () => {
      const Row = z.object({ id: z.string(), it });
      const faux = new Faux({ read: zod(), from: { Row } });

      for (let seed = 1; seed <= 30; seed += 1) {
        expect(() => faux.scene({ seed }).make(Row)).not.toThrow();
      }
    });
  }
});
