import type { Schema } from "@priemskiyyy/faux";
import type { Builder } from "src/packages/types/Builder";
import type { LeafPlan } from "src/packages/types/LeafPlan";

export const buildLeaf = <One extends Schema>(
  plan: LeafPlan,
  builder: Builder<One>,
): One => {
  if (plan.is === "list") {
    const { of, least, more } = plan;

    return builder.list(buildLeaf(of, builder), least, least + more);
  }

  if (plan.is === "set") {
    const { of, least, more } = plan;

    // Not every value is there often enough for two that differ.
    const size = Math.min(1, least);

    return builder.set(buildLeaf(of, builder), size, size + more);
  }

  if (plan.is === "nullable") {
    return builder.nullable(buildLeaf(plan.of, builder));
  }

  if (plan.is === "maybe") {
    return builder.maybe(buildLeaf(plan.of, builder));
  }

  if (plan.is === "record") {
    return builder.record(buildLeaf(plan.of, builder));
  }

  if (plan.is === "pair") {
    return builder.pair(buildLeaf(plan.a, builder), buildLeaf(plan.b, builder));
  }

  if (plan.is === "object") {
    return builder.object([
      { name: "a", schema: buildLeaf(plan.a, builder), isOptional: false },
      {
        name: "b",
        schema: buildLeaf(plan.b, builder),
        isOptional: plan.isLoose,
      },
    ]);
  }

  if ("least" in plan) {
    return builder.simple(plan.is, plan.least, plan.least + plan.more);
  }

  return builder.simple(plan.is, 0, 0);
};
