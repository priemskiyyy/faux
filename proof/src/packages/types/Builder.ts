import type { Reader, Schema } from "@priemskiyyy/faux";
import type { Field } from "src/packages/types/Field";
import type { KindPlan } from "src/packages/types/KindPlan";
import type { LeafPlan } from "src/packages/types/LeafPlan";

type Simple = Exclude<
  LeafPlan["is"],
  "list" | "maybe" | "nullable" | "object" | "pair" | "record" | "set"
>;

/** How one library writes down what a plan says. */
export type Builder<One extends Schema> = {
  name: string;
  read: Reader;
  id: (id: KindPlan["id"]) => One;
  simple: (is: Simple, least: number, most: number) => One;
  list: (of: One, least: number, most: number) => One;
  nullable: (of: One) => One;
  /** There or not: an option, or `null` where the library has none. */
  maybe: (of: One) => One;
  set: (of: One, least: number, most: number) => One;
  map: (key: One, of: One) => One;
  /** An object with any names. */
  record: (of: One) => One;
  pair: (a: One, b: One) => One;
  object: (fields: Field<One>[]) => One;
  /** The same as a class, where the library has classes. */
  classOf: (name: string, fields: Field<One>[]) => One;
  /** With anything under any other name. */
  open: (fields: Field<One>[]) => One;
  oneOf: (values: string[]) => One;
  /** The same fields twice, ON and OFF. */
  states: (fields: Field<One>[]) => One;
  isRight: (schema: One, value: unknown) => boolean;
};
