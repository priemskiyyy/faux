import type { About } from "src/types/About";
import type { Reader } from "src/types/Reader";
import type { Values } from "src/types/Values";

export type FauxOptions = {
  /** How to read your schemas: `zod()`, or several. */
  read: Reader | Reader[];
  /** What else exists: `import * as schemas`. Only with it in view does an id lead to somebody. */
  from?: object | object[];
  /** Other sources of values, such as `faker({ sdk })`. The first one that knows a field wins. */
  values?: Values[];
  /** What the schemas cannot say themselves. */
  about?: About[];
  /** Another number gives other data, and the same number always the same. */
  seed?: number;
};
