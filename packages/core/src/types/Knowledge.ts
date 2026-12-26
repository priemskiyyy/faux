import type { At } from "src/types/At";
import type { Keys } from "src/types/Keys";
import type { Schema } from "src/types/Schema";
import type { Tools } from "src/types/Tools";

/**
 * What a schema cannot say by itself.
 *
 * @example
 * ```ts
 * about(Order, { fields: { total: ({ lines }) => sum(lines) } });
 * ```
 */
export type Knowledge<T> = {
  /** What it is called: `order` gives `order-1`. Without it, the name of the export. */
  name?: string;
  /** Whose id a field holds, where the schema has only a plain text. */
  links?: { [Key in Keys<T>]?: Schema<{ id: At<T, Key> }> };
  /** Worked out from everything else, once that is there. */
  fields?: {
    [Key in Keys<T>]?: At<T, Key> | ((made: T, tools: Tools) => At<T, Key>);
  };
  /** What a good one looks like, for a small schema such as a price or an address, wherever it is used. */
  value?: (tools: Tools) => T;
};
