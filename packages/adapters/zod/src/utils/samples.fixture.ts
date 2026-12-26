import type { Samples } from "@priemskiyyy/faux/testing";
import { z } from "zod/v4";

const PersonId = z.string();
const Person = z.object({ id: PersonId, name: z.string() });
const FolderId = z.string();

const Reply = z.object({
  id: z.string(),
  get replies() {
    return z.array(Reply);
  },
});

const Range = z
  .object({ from: z.number().min(0).max(20), to: z.number().min(0).max(20) })
  .refine(({ from, to }) => from <= to);

const Team = z.object({
  id: z.string(),
  kind: z.enum(["A", "B", "C"]),
  lead: Person.pick({ id: true }),
  members: z.array(Person).min(1).max(3),
  boss: PersonId.nullable(),
  nick: z.string().optional(),
  size: z.number().int().min(1).max(9),
  short: z.string().min(2).max(5),
  isOpen: z.boolean(),
  state: z.discriminatedUnion("is", [
    z.object({ is: z.literal("NEW") }),
    z.object({ is: z.literal("DONE"), by: z.string() }),
  ]),
  range: Range,
});

const Folder = z.object({ id: FolderId, parent: FolderId.nullable() });

export const samples: Samples = { PersonId, Person, Team, Folder, Reply };
