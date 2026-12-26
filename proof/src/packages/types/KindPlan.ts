import type { FieldPlan } from "src/packages/types/FieldPlan";
import type { LinkPlan } from "src/packages/types/LinkPlan";

/** Something with an id. */
export type KindPlan = {
  id: "number" | "pattern" | "text" | "uuid";
  fields: FieldPlan[];
  links: LinkPlan[];
  /** What somebody added a day later, in a field called `added`. */
  added: FieldPlan | null;
  /**
   * Whether it is ON with a green light, or OFF with a red one and says why, and what others say of that in their part of it: nothing, the same, or a status and a light that do not know of each other.
   */
  states: "none" | "hidden" | "same" | "loose";
  /** Whether the part that others have of it needs what may be missing in the row: every field, and something in it. */
  isStrict: boolean;
  /** Whether the row is an instance of a class, where the library has classes and the row has no states. */
  isClass: boolean;
  /** Whether the row takes anything under any other name. */
  isOpen: boolean;
};
