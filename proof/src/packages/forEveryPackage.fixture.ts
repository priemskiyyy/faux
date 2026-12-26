import type { Schema } from "@priemskiyyy/faux";
import fc from "fast-check";
import { buildPackage } from "src/packages/buildPackage";
import { effectBuilder } from "src/packages/effectBuilder";
import { planPackage } from "src/packages/planPackage.fixture";
import { RUN } from "src/packages/RUN";
import type { Builder } from "src/packages/types/Builder";
import type { BuiltPackage } from "src/packages/types/BuiltPackage";
import type { FieldPlan } from "src/packages/types/FieldPlan";
import type { LinkPlan } from "src/packages/types/LinkPlan";
import type { PackagePlan } from "src/packages/types/PackagePlan";
import { zodBuilder } from "src/packages/zodBuilder";
import { test } from "vitest";

const SECONDS = 60 + RUN.numRuns;

type Case = {
  plan: PackagePlan;
  /** The schemas of a plan, always new ones. */
  build: (plan?: PackagePlan) => BuiltPackage;
  seed: number;
  /** What somebody adds to one of the kinds a day later. */
  added: { at: number; field: FieldPlan; link: LinkPlan };
};

/** One law for any package, with both libraries. When it does not hold, fast-check shows the smallest package that breaks it. */
export const forEveryPackage = (law: string, check: (one: Case) => void) => {
  const run = <One extends Schema>(builder: Builder<One>) => {
    test(
      `${law}, with ${builder.name}`,
      () => {
        fc.assert(
          fc.property(
            planPackage.whole,
            fc.integer({ min: 1, max: 1_000_000 }),
            fc.record({
              at: fc.nat({ max: 8 }),
              field: planPackage.field,
              link: planPackage.link,
            }),
            (plan, seed, added) => {
              check({
                plan,
                build: (other = plan) => buildPackage(other, builder),
                seed,
                added,
              });
            },
          ),
          RUN,
        );
      },
      SECONDS * 1000,
    );
  };

  run(zodBuilder);
  run(effectBuilder);
};
