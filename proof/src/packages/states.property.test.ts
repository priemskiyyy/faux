import type { Scene } from "@priemskiyyy/faux";
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import fc from "fast-check";
import { assertUnreachable } from "src/assertUnreachable";
import { readPath } from "src/packages/readPath";
import { RUN } from "src/packages/RUN";
import { expect, test } from "vitest";
import { z } from "zod/v4";

const RoleId = z.string().brand("RoleId");
const Role = z.object({ id: RoleId, name: z.string(), level: z.int() });

/** What a state has besides its name, in the row and in a part that knows this state. */
type StatePlan = {
  row: "id" | "nothing" | "ref" | "role" | "text";
  part: "less" | "nothing" | "same";
};

const toShape = (holds: StatePlan["row"]): z.ZodRawShape => {
  if (holds === "nothing") {
    return {};
  }

  if (holds === "text") {
    return { text: z.string() };
  }

  if (holds === "id") {
    return { id: RoleId };
  }

  if (holds === "ref") {
    return Role.pick({ id: true, name: true }).shape;
  }

  if (holds === "role") {
    return Role.shape;
  }

  return assertUnreachable(holds);
};

const toLess = (holds: StatePlan["row"]) => {
  if (holds === "ref" || holds === "role") {
    return "id";
  }

  return holds;
};

const plan: fc.Arbitrary<StatePlan> = fc.record({
  row: fc.constantFrom("nothing", "text", "id", "ref", "role"),
  part: fc.constantFrom("same", "less", "nothing"),
});

const build = (plans: StatePlan[]) => {
  const toState = (holds: StatePlan["row"], at: number) =>
    z.object({ kind: z.literal(`STATE_${at}`), ...toShape(holds) });

  const known = plans.flatMap(({ row, part }, at) => {
    if (part === "nothing") {
      return [];
    }

    return [toState(part === "less" ? toLess(row) : row, at)];
  });

  const Member = z.object({
    id: z.string().brand("MemberId"),
    role: z.union(plans.map(({ row }, at) => toState(row, at))),
  });

  const ChangeRole = z.object({ id: Member.shape.id, role: z.union(known) });

  return { Member, ChangeRole };
};

test(
  "a part may know fewer states than its row",
  () => {
    const plans = fc
      .array(plan, { minLength: 1, maxLength: 5, size: "max" })
      .filter((all) => all.some(({ part }) => part !== "nothing"));

    fc.assert(
      fc.property(plans, fc.nat({ max: 1_000_000 }), (all, seed) => {
        const { Member, ChangeRole } = build(all);
        const faux = new Faux({ read: zod(), from: { RoleId, Role, Member } });

        for (const toWay of [
          ({ make }: Scene) => make,
          ({ make }: Scene) => make.smallest,
          ({ make }: Scene) => make.largest,
        ]) {
          const scene = faux.scene({ seed });
          const change = toWay(scene)(ChangeRole);
          const { made } = scene;
          const ids = made(Role).map(({ id }) => id);

          expect(ChangeRole.safeParse(change).success).toBe(true);
          expect(made(Member)).toMatchObject([change]);
          expect(ids).toEqual(readPath(change, ["role", "id"]));
        }
      }),
      { ...RUN, numRuns: RUN.numRuns * 4 },
    );
  },
  (60 + RUN.numRuns) * 1000,
);
