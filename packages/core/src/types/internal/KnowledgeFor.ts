import type { Knowledge } from "src/types/Knowledge";
import type { OutputOf } from "src/types/OutputOf";

/** What there is to say of a schema, with a question in it for the same reason as in `WorkFor`. */
export type KnowledgeFor<S> =
  OutputOf<S> extends unknown ? Knowledge<OutputOf<S>> : never;
