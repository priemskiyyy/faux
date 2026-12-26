import type { OutputOf } from "src/types/OutputOf";
import type { Work } from "src/types/Work";

/** The function for a schema. The question in it is always answered with yes: TypeScript only waits with it until it knows the schema, and then reads what the function gives. Without that, a status in it would be any text. */
export type WorkFor<S> =
  OutputOf<S> extends unknown ? Work<OutputOf<S>> : never;
