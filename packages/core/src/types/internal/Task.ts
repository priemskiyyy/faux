import type { Base } from "src/types/internal/Base";
import type { Clue } from "src/types/internal/Clue";
import type { Entity } from "src/types/internal/Entity";
import type { Known } from "src/types/internal/Known";
import type { Place } from "src/types/internal/Place";
import type { Source } from "src/types/internal/Source";
import type { Taken } from "src/types/internal/Taken";

/** One part of a fake that has to be filled. */
export type Task = {
  place: Place;
  /** What somebody said by hand. It is there in the end, or the schema refuses the whole. */
  over: unknown;
  base: Base | null;
  /** What somebody said, of the fields next to it first and of those around it last. */
  near: unknown[];
  /** What a rule may be about in this try, and nothing in every usual one. A field follows the first that says something about it. */
  clues: Clue[];
  /** What these clues can be about, of the fields next to it first. */
  sources: Source[];
  /** Whether a clue may ask for somebody else, where they came only for this one. */
  canAsk: boolean;
  taken: Taken;
  /** Another one for every new try, so that a try again gives something else. */
  salt: string;
  /** How often this, or something around it, was tried before. */
  turn: number;
  /** The tries of the rule that failed last, and how many loops there were around it. */
  rule: { loops: number; turn: number; salt: string };
  /** The keys of all that is around it, and how often one of them came again. That is how a schema looks that holds itself. */
  around: unknown[];
  loops: number;
  /** Whose id this is, where `about` said so. */
  link: Entity | null;
  /** Whether two that belong to the same kind of owner may belong to different ones, for a rule such as "from is not to". */
  canPart: boolean;
  /** What `about` said of the union that this is a member of. */
  known: Known | null;
  isRoot: boolean;
};
