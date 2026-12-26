import type { Reader, Schema } from "@priemskiyyy/faux";
import type { BuiltKind } from "src/packages/types/BuiltKind";

export type BuiltPackage = {
  read: Reader;
  from: Record<string, Schema>;
  kinds: BuiltKind[];
  isTree: boolean;
};
