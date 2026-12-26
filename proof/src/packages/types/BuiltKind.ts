import type { Schema } from "@priemskiyyy/faux";
import type { Ref } from "src/packages/types/Ref";

export type BuiltKind = {
  /** As `made.all()` calls it. */
  name: string;
  schema: Schema;
  refs: Ref[];
  /** The fields that lead to nobody. */
  own: string[];
  /** What can be said besides its fields, because it is open. */
  more: Record<string, unknown>;
  isRight: (value: unknown) => boolean;
  /** Whether the part that others have of it can say what this one is. */
  canBeShown: (value: unknown) => boolean;
};
