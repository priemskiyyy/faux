import fc from "fast-check";
import type { FieldPlan } from "src/packages/types/FieldPlan";
import type { KindPlan } from "src/packages/types/KindPlan";
import type { LeafPlan } from "src/packages/types/LeafPlan";
import type { LinkPlan } from "src/packages/types/LinkPlan";
import type { PackagePlan } from "src/packages/types/PackagePlan";

const least = fc.nat({ max: 6 });
const more = fc.nat({ max: 9 });

const { leaf } = fc.letrec<{ leaf: LeafPlan }>((tie) => ({
  leaf: fc.oneof(
    { depthSize: "small", withCrossShrink: true },
    fc.record({
      is: fc.constantFrom(
        "choice",
        "date",
        "either",
        "email",
        "fixed",
        "flag",
        "pattern",
        "span",
      ),
    }),
    fc.record({
      is: fc.constantFrom("text", "number", "whole"),
      least,
      more,
    }),
    fc.record({
      is: fc.constantFrom("list", "set"),
      of: tie("leaf"),
      least: fc.nat({ max: 2 }),
      more: fc.nat({ max: 4 }),
    }),
    fc.record({
      is: fc.constantFrom("nullable", "maybe", "record"),
      of: tie("leaf"),
    }),
    fc.record({
      is: fc.constant("object"),
      a: tie("leaf"),
      b: tie("leaf"),
      isLoose: fc.boolean(),
    }),
    fc.record({ is: fc.constant("pair"), a: tie("leaf"), b: tie("leaf") }),
  ),
}));

const field: fc.Arbitrary<FieldPlan> = fc.record({
  of: leaf,
  isOptional: fc.boolean(),
});

const link: fc.Arbitrary<LinkPlan> = fc.record({
  to: fc.nat({ max: 8 }),
  as: fc.constantFrom(
    "id",
    "ids",
    "part",
    "parts",
    "row",
    "optional id",
    "nullable id",
    "maybe id",
    "nullable part",
    "maybe part",
    "ids of a set",
    "ids of a map",
    "parts of a set",
    "parts by id",
  ),
  word: fc.constantFrom("", "main", "other"),
});

const kind: fc.Arbitrary<KindPlan> = fc.record({
  id: fc.constantFrom("text", "number", "uuid", "pattern"),
  fields: fc.array(field, { minLength: 1, maxLength: 3, size: "max" }),
  links: fc.array(link, { maxLength: 3, size: "max" }),
  added: fc.constant(null),
  states: fc.constantFrom("none", "hidden", "same", "loose"),
  isStrict: fc.boolean(),
  isClass: fc.boolean(),
  isOpen: fc.boolean(),
});

/** Any package of up to nine kinds, which is more than Faux follows in one chain. */
export const planPackage = {
  whole: fc.record({
    isTree: fc.boolean(),
    isShared: fc.boolean(),
    hasIds: fc.boolean(),
    hasRefs: fc.boolean(),
    kinds: fc.array(kind, { minLength: 2, maxLength: 9, size: "max" }),
  }) satisfies fc.Arbitrary<PackagePlan>,
  field,
  link,
};
