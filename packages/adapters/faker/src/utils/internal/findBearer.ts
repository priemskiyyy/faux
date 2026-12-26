import type { Field } from "@priemskiyyy/faux";
import type { Bearer } from "src/types/internal/Bearer";

/** An agent, a host or an operator may also be a program, so they are none of these. */
const PEOPLE = [
  "admin",
  "applicant",
  "artist",
  "assignee",
  "assistant",
  "attendee",
  "author",
  "buyer",
  "caller",
  "candidate",
  "child",
  "citizen",
  "client",
  "coach",
  "colleague",
  "commenter",
  "contact",
  "courier",
  "creator",
  "customer",
  "dentist",
  "developer",
  "director",
  "doctor",
  "driver",
  "editor",
  "employee",
  "engineer",
  "friend",
  "guest",
  "instructor",
  "invitee",
  "judge",
  "lawyer",
  "leader",
  "learner",
  "lecturer",
  "manager",
  "member",
  "mentor",
  "moderator",
  "nurse",
  "organizer",
  "owner",
  "parent",
  "participant",
  "passenger",
  "patient",
  "payer",
  "people",
  "person",
  "physician",
  "pilot",
  "player",
  "practitioner",
  "recipient",
  "referee",
  "renter",
  "reporter",
  "representative",
  "requester",
  "resident",
  "reviewer",
  "seller",
  "sender",
  "signer",
  "speaker",
  "staff",
  "student",
  "subscriber",
  "teacher",
  "technician",
  "therapist",
  "trainer",
  "translator",
  "traveler",
  "user",
  "visitor",
  "volunteer",
  "waiter",
  "winner",
  "worker",
  "writer",
];

/** Everything else is a thing. A `depot 1` can still be read, and a depot that is called Amon Weight is wrong. */
const BEARERS = new Map<string, Bearer>([
  ["brand", "company"],
  ["company", "company"],
  ["employer", "company"],
  ["organisation", "company"],
  ["organization", "company"],
  ["shop", "company"],
  ["store", "company"],
  ["supplier", "company"],
  ["tenant", "company"],
  ["vendor", "company"],
  ["workspace", "company"],
  ["article", "product"],
  ["item", "product"],
  ["product", "product"],
  ["city", "city"],
  ["country", "country"],
  ...PEOPLE.map((word): [string, Bearer] => [word, "person"]),
]);

/** `city` for `cities`, `status` for `statuses` and `tag` for `tags`. */
const listSingulars = (word: string) => [
  word,
  word.replace(/ies$/, "y"),
  word.replace(/es$/, ""),
  word.replace(/s$/, ""),
];

export const findBearer = ({ fake, path }: Field): Bearer => {
  const part = path.split(".").at(-2) ?? fake;
  const [word = ""] = part.match(/[A-Z]?[a-z]+$/) ?? [];

  for (const one of listSingulars(word.toLowerCase())) {
    const bearer = BEARERS.get(one);

    if (bearer !== undefined) {
      return bearer;
    }
  }

  return "thing";
};
