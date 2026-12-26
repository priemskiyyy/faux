/**
 * What went wrong.
 *
 * - `UNKNOWN_SCHEMA`: no reader in `read` knows this schema
 * - `UNKNOWN_FIELD`: you said something of a field that is not there
 * - `NO_BRANCH`: no member of a union has all that you said together
 * - `NO_VALUE`: nobody knows a value for a field, so `about` has to say one
 * - `NO_ID_LEFT`: every id that this schema can have is taken
 * - `NOTHING_TO_PICK`: `pick` was given an empty list
 * - `REFUSED`: the schema does not take what came out, often because of what you said
 */
export type FauxErrorCode =
  | "UNKNOWN_SCHEMA"
  | "UNKNOWN_FIELD"
  | "NO_BRANCH"
  | "NO_VALUE"
  | "NO_ID_LEFT"
  | "NOTHING_TO_PICK"
  | "REFUSED";
