/** A value that belongs to nobody. `more` is what the most is on top of the least. */
export type LeafPlan =
  | { is: "text" | "number" | "whole"; least: number; more: number }
  | {
      is:
        | "choice"
        | "date"
        | "either"
        | "email"
        | "fixed"
        | "flag"
        | "pattern"
        // Two numbers in the right order, which only a rule over both of them says.
        | "span";
    }
  | { is: "list" | "set"; of: LeafPlan; least: number; more: number }
  | { is: "maybe" | "nullable" | "record"; of: LeafPlan }
  | { is: "object"; a: LeafPlan; b: LeafPlan; isLoose: boolean }
  | { is: "pair"; a: LeafPlan; b: LeafPlan };
