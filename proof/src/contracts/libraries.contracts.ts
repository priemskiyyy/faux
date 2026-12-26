import { about } from "@priemskiyyy/faux";
import { type } from "arktype";
import { Schema } from "effect";
import * as v from "valibot";
import { given, use } from "src/contracts/given.fixture";
import * as mini from "zod/mini";

// The core knows no schema library. All of these infer, whether their reader exists yet or not.

const { make } = given;

const Tag = v.object({
  id: v.string(),
  color: v.picklist(["RED", "BLUE"]),
});

const color: "RED" | "BLUE" = make(Tag, { color: "RED" }).color;
const blue: string = make.every(Tag, "color").BLUE.id;

about(Tag, { fields: { color: "RED" } });
// @ts-expect-error Valibot: a wrong color [names "RED" "BLUE"]
make(Tag, { color: "GREEN" });

const Pet = type({ id: "string", kind: "'CAT' | 'DOG'" });
const kind: "CAT" | "DOG" = make(Pet).kind;

// @ts-expect-error ArkType: a wrong kind [names "CAT" "DOG"]
make(Pet, { kind: "COW" });

const Cup = mini.object({ id: mini.string(), size: mini.enum(["S", "L"]) });
const size: "S" | "L" = make(Cup).size;

// @ts-expect-error Zod Mini: a wrong size [names "S" "L"]
make(Cup, { size: "M" });

const PersonId = Schema.String.pipe(Schema.brand("PersonId"));

const Person = Schema.Struct({
  id: PersonId,
  mood: Schema.Literals(["GOOD", "BAD"]),
  tags: Schema.Array(Schema.Struct({ text: Schema.String })),
  born: Schema.Struct({ at: Schema.DateTimeUtcFromString }),
});

const person = make(Person, { tags: [{ text: "a" }, {}] });
const mood: "GOOD" | "BAD" = person.mood;

// Effect's lists are readonly, and a made one still has to go in again.
make(Person, person, { mood: "BAD" });
make(Person, { id: person.id });
// @ts-expect-error Effect: a wrong mood [names "GOOD" "BAD"]
make(Person, { mood: "SAD" });
// @ts-expect-error Effect: a plain text is not a person's id
make(Person, { id: "person-1" });

use(color, blue, kind, size, mood);
