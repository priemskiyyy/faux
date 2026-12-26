import type { Samples } from "@priemskiyyy/faux/testing";
import { Schema } from "effect";

/** Effect cannot infer the type of a schema that holds itself. */
type Thread = { id: string; replies: Thread[] };

const PersonId = Schema.String.pipe(Schema.brand("PersonId"));
const Person = Schema.Struct({ id: PersonId, name: Schema.String });

const FolderId = Schema.String.check(Schema.isPattern(/^folder-\d+$/));

const Reply: Schema.Codec<Thread> = Schema.Struct({
  id: Schema.String,
  replies: Schema.mutable(
    Schema.Array(Schema.suspend((): Schema.Codec<Thread> => Reply)),
  ),
});

const Small = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 20 }));

const Range = Schema.Struct({ from: Small, to: Small }).check(
  Schema.makeFilter(({ from, to }) => from <= to),
);

const Team = Schema.Struct({
  id: Schema.String,
  kind: Schema.Literals(["A", "B", "C"]),
  lead: Schema.Struct({ id: PersonId }),
  members: Schema.mutable(
    Schema.Array(Person).check(Schema.isMinLength(1), Schema.isMaxLength(3)),
  ),
  boss: Schema.NullOr(PersonId),
  nick: Schema.optionalKey(Schema.String),
  size: Schema.Int.check(Schema.isBetween({ minimum: 1, maximum: 9 })),
  short: Schema.String.check(Schema.isMinLength(2), Schema.isMaxLength(5)),
  isOpen: Schema.Boolean,
  state: Schema.Union([
    Schema.Struct({ is: Schema.Literal("NEW") }),
    Schema.Struct({ is: Schema.Literal("DONE"), by: Schema.String }),
  ]),
  range: Range,
});

const Folder = Schema.Struct({
  id: FolderId,
  parent: Schema.NullOr(FolderId),
});

/** What the shared suite asks for. A brand is more than a text to TypeScript, so the suite gets the id without it. */
export const samples: Samples = {
  PersonId: Schema.toType(PersonId),
  Person,
  Team,
  Folder,
  Reply,
};
