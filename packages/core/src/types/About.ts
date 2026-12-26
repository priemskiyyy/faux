import type { Tools } from "src/types/Tools";

/** What `about()` gives you: hand it to `new Faux({ about: [...] })`. */
export type About = {
  schema: unknown;
  name?: string;
  links?: object;
  fields?: object;
  value?: (tools: Tools) => unknown;
};
