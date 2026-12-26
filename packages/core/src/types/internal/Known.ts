import type { About } from "src/types/About";

/** All that `about` said of one schema, put together. */
export type Known = {
  links: Map<string, unknown>;
  fields: Map<string, unknown>;
  value: Exclude<About["value"], undefined> | null;
};
