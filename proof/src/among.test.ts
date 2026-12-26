import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const SEEDS = Array.from({ length: 30 }, (_, seed) => seed);

const UserId = z.string().brand("UserId");
const User = z.object({ id: UserId, name: z.string() });
const Role = z.enum(["ADMIN", "GUEST"]);
const owned = { id: z.string(), name: z.string(), ownerId: UserId };

/** The ways in which a contract says that somebody is one of several. */
const rules = {
  "one of the ids in a list": z
    .object({ ...owned, memberIds: z.array(UserId) })
    .refine(({ ownerId, memberIds }) => memberIds.includes(ownerId)),
  "one of the ids in a set": z
    .object({ ...owned, memberIds: z.set(UserId) })
    .refine(({ ownerId, memberIds }) => memberIds.has(ownerId)),
  "one of three": z
    .object({ ...owned, memberIds: z.array(UserId).min(3) })
    .refine(({ ownerId, memberIds }) => memberIds.includes(ownerId)),
  "a key of a record": z
    .object({ ...owned, roles: z.record(UserId, Role) })
    .refine(({ ownerId, roles }) => ownerId in roles),
  "one of the parts in a list": z
    .object({ id: z.string(), owner: User, members: z.array(User) })
    .refine(({ owner, members }) => members.some(({ id }) => id === owner.id)),
  "one of those who came before": z
    .object({ id: z.string(), members: z.array(User), ownerId: UserId })
    .refine(({ ownerId, members }) => members.some(({ id }) => id === ownerId)),
  "the last one": z
    .object({ id: z.string(), queue: z.array(User), lastId: UserId })
    .refine(({ queue, lastId }) => queue.at(-1)?.id === lastId),
  "one of several, in each of many": z.object({
    id: z.string(),
    teams: z
      .array(
        z
          .object({ ownerId: UserId, memberIds: z.array(UserId) })
          .refine(({ ownerId, memberIds }) => memberIds.includes(ownerId)),
      )
      .max(3),
  }),
};

describe("somebody is", () => {
  for (const [name, Team] of Object.entries(rules)) {
    test(name, () => {
      const faux = new Faux({ read: zod(), from: { UserId, User, Team } });

      for (const seed of SEEDS) {
        const { make } = faux.scene({ seed });

        for (const one of [
          make(Team),
          make.smallest(Team),
          make.largest(Team),
        ]) {
          expect(Team.safeParse(one).error).toBeUndefined();
        }
      }
    });
  }

  test("one of several, with Effect", () => {
    const PersonId = Schema.String.pipe(Schema.brand("PersonId"));
    const Person = Schema.Struct({ id: PersonId, name: Schema.String });

    const Club = Schema.Struct({
      id: Schema.String,
      ownerId: PersonId,
      memberIds: Schema.Array(PersonId),
    }).check(
      Schema.makeFilter(({ ownerId, memberIds }) =>
        memberIds.includes(ownerId),
      ),
    );

    const faux = new Faux({ read: effect(), from: { PersonId, Person, Club } });

    for (const seed of SEEDS) {
      const { make, made } = faux.scene({ seed });
      const { ownerId, memberIds } = make(Club);

      expect(memberIds).toContain(ownerId);
      expect(made(Person).map(({ id }) => id)).toContain(ownerId);
    }
  });
});

describe("where the owner is one of the members", () => {
  const Team = rules["one of the ids in a list"];
  const faux = new Faux({ read: zod(), from: { UserId, User, Team } });

  test("everybody is somebody else but for the owner", () => {
    for (const seed of SEEDS) {
      const { make, made } = faux.scene({ seed });
      const { memberIds } = make(Team, { memberIds: undefined });

      expect(new Set(memberIds).size).toBe(memberIds.length);
      expect(made(User).map(({ id }) => id)).toEqual(memberIds);
    }
  });

  test("the name of a team is no id of a person, whoever you say", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });
      const ada = make(User, { name: "Ada" });

      expect(make(Team, { ownerId: ada.id }).name).toBe("team 1");
    }
  });

  test("where only about says whose an id is, it is never the id of nobody", () => {
    const Plain = z
      .object({
        id: z.string(),
        memberIds: z.array(UserId),
        ownerId: z.string(),
        password: z.string(),
        again: z.string(),
      })
      .refine(({ password, again }) => password === again);

    const plain = new Faux({
      read: zod(),
      from: { User, Plain },
      about: [about(Plain, { links: { ownerId: User } })],
    });

    for (const seed of SEEDS) {
      const { make, made } = plain.scene({ seed });
      const { ownerId } = make(Plain);

      expect(made(User).map(({ id }) => id)).toContain(ownerId);
    }
  });

  test("whom you say as the owner is a member", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });
      const ada = make(User);

      expect(make(Team, { ownerId: ada.id }).memberIds).toContain(ada.id);
    }
  });

  test("one of the members that you say is the owner", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });
      const memberIds = make.many(User, 3).map(({ id }) => id);

      expect(memberIds).toContain(make(Team, { memberIds }).ownerId);
    }
  });

  test("a shared one is both", () => {
    for (const seed of SEEDS) {
      const { make, share } = faux.scene({ seed });
      const ada = share(User);
      const { ownerId, memberIds } = make(Team);

      expect(ownerId).toBe(ada.id);
      expect(memberIds).toContain(ada.id);
    }
  });

  test("a later one has the same owner and the same members", () => {
    for (const seed of SEEDS) {
      const { make } = faux.scene({ seed });
      const team = make(Team);

      expect(make(Team, team, { name: "Blue" })).toEqual({
        ...team,
        name: "Blue",
      });
    }
  });
});
