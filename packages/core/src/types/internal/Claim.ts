import type { Entity } from "src/types/internal/Entity";

/** Everyone who has the same id schema, and what tells whether it is a schema for that id alone. */
export type Claim = {
  claimants: Entity[];
  /** What the schema is called where it is exported, and its brand. */
  names: Set<string>;
  /** Something that is no id has this schema too. */
  isPlainToo: boolean;
};
