import type { KindPlan } from "src/packages/types/KindPlan";

/** A whole package of schemas, as plain data. So fast-check can make it smaller when something is wrong with it. */
export type PackagePlan = {
  /** Whether each kind only needs kinds before it. Otherwise they may need each other in a circle. */
  isTree: boolean;
  /** One id schema for all of them, so that only the name of a field says whose id it is. */
  isShared: boolean;
  /** Whether the package exports the schemas of the ids, too. */
  hasIds: boolean;
  /** Whether it exports the parts that others have of a kind, such as `CustomerRef`. */
  hasRefs: boolean;
  kinds: KindPlan[];
};
