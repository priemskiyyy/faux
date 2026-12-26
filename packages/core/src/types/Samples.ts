import type { Schema } from "src/types/Schema";

type PersonId = string;

type Reply = { id: string; replies: Reply[] };

/**
 * The same few schemas, written in the library that a reader reads. The types say what each has to be, and the comments what they cannot say.
 *
 * @example
 * ```ts
 * testReader({ test, read: valibot(), samples: { PersonId, Person, Team, Folder, Reply } });
 * ```
 */
export type Samples = {
  PersonId: Schema<PersonId>;
  Person: Schema<{ id: PersonId; name: string }>;
  Team: Schema<{
    id: string;
    kind: "A" | "B" | "C";
    /** A part of a person: only the id. */
    lead: { id: PersonId };
    /** One to three. */
    members: { id: PersonId; name: string }[];
    boss: PersonId | null;
    nick?: string | undefined;
    /** A whole number, 1 to 9. */
    size: number;
    /** 2 to 5 characters. */
    short: string;
    isOpen: boolean;
    state: { is: "NEW" } | { is: "DONE"; by: string };
    /** With a rule over both: `from` is not above `to`. Each is 0 to 20. */
    range: { from: number; to: number };
  }>;
  /** `parent` has the same id schema as `id`. */
  Folder: Schema<{ id: string; parent: string | null }>;
  /** Holds itself. */
  Reply: Schema<Reply>;
};
