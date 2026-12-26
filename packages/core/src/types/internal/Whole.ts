/** What is given as a whole or not at all: nobody fills up half a date. */
export type Whole =
  | Date
  | RegExp
  | Error
  | Uint8Array
  | Map<unknown, unknown>
  | Set<unknown>
  | ((...args: never[]) => unknown)
  // Effect's moments. The core does not know Effect, but this is how they say what they are.
  | { "~effect/time/DateTime": unknown };
