import type { FauxOptions } from "src/types/FauxOptions";
import type { Test } from "src/types/Test";
import type { Faux } from "src/utils/Faux";

export type SweepOptions = {
  test: Test;
  /** The one that your tests use, with everything that `about` says. */
  faux: Faux;
  /** The package. What is not a schema in it is passed over. */
  from: NonNullable<FauxOptions["from"]>;
};
