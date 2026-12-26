import { Faux } from "@priemskiyyy/faux";
import type { HashMap, Option } from "effect";
import { Schema } from "effect";
import { effect } from "src/utils/effect";
import { describe, expect, test } from "vitest";

type Chain = { name: string; next: Option.Option<Chain> };
type Tree = { name: string; inside: { [name: string]: Tree } };
type Circle = { name: string; friends: HashMap.HashMap<string, Circle> };

const { String: Text } = Schema;

const Step: Schema.Codec<Chain> = Schema.Struct({
  name: Text,
  next: Schema.Option(Schema.suspend(() => Step)),
});

const Folder: Schema.Codec<Tree> = Schema.Struct({
  name: Text,
  inside: Schema.Record(
    Text,
    Schema.suspend(() => Folder),
  ),
});

const Person: Schema.Codec<Circle> = Schema.Struct({
  name: Text,
  friends: Schema.HashMap(
    Text,
    Schema.suspend(() => Person),
  ),
});

const Group = Schema.Struct({
  name: Text,
  people: Schema.ReadonlySet(Schema.Option(Person)),
});

/** What holds itself through something that is made as a whole. */
const endless = {
  "an option of itself": Step,
  "a record of itself": Folder,
  "a map of itself": Person,
  "a set of those": Group,
  "a tree": Schema.Tree(Text),
};

describe("ends", () => {
  for (const [name, it] of Object.entries(endless)) {
    test(name, () => {
      const Row = Schema.Struct({ id: Text, it });
      const faux = new Faux({ read: effect(), from: { Row } });

      for (let seed = 1; seed <= 10; seed += 1) {
        expect(() => faux.scene({ seed }).make(Row)).not.toThrow();
      }
    });
  }
});
