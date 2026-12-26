import type { LinkShape } from "src/types/internal/LinkShape";
import type { ListShape } from "src/types/internal/ListShape";
import type { LiteralShape } from "src/types/internal/LiteralShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { UnionShape } from "src/types/internal/UnionShape";
import type { ValueShape } from "src/types/internal/ValueShape";

/**
 * All that Faux has to know of a schema, and what a reader turns it into. The same schema has the same `key` wherever it is used, because that is how Faux finds out whose an id is.
 */
export type Shape =
  ObjectShape | UnionShape | ListShape | LiteralShape | LinkShape | ValueShape;
