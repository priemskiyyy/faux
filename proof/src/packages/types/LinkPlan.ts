/** One kind that belongs to another. `to` is the number of the other one, wrapped around where there are fewer. */
export type LinkPlan = {
  to: number;
  as:
    | "id"
    | "ids"
    // As the keys of a map.
    | "ids of a map"
    | "ids of a set"
    | "maybe id"
    | "maybe part"
    | "nullable id"
    | "nullable part"
    | "optional id"
    | "part"
    | "parts"
    // Each at its own id, in a map.
    | "parts by id"
    | "parts of a set"
    // The whole schema of the other one, and not only its id.
    | "row";
  /** What stands before the name of the other one: `mainCustomerId`. */
  word: "" | "main" | "other";
};
