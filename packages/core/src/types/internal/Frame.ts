import type { Answer } from "src/types/internal/Answer";
import type { Draft } from "src/types/internal/Draft";
import type { Entity } from "src/types/internal/Entity";
import type { Entry } from "src/types/internal/Entry";
import type { Heard } from "src/types/internal/Heard";
import type { Mode } from "src/types/internal/Mode";
import type { Need } from "src/types/internal/Need";
import type { Experience } from "src/utils/internal/Experience";

/** A fake that is being made right now. */
export type Frame = {
  entity: Entity;
  mode: Mode;
  /** Whether somebody else goes by its id, so that it has to have one. */
  isNeeded: boolean;
  /** As soon as it is known, so that whoever needs this one in a circle can point to it. */
  id: unknown;
  fields: Map<string, unknown>;
  /** Those that nobody has to wait for, because they are there or left out. */
  done: Set<string>;
  needs: Need[];
  /** What some of its fields may not have, because whoever needs it cannot say that: nothing at all, or `null`. */
  refused: Map<string, unknown[]>;
  /** The fields in which whoever needs this one asked for something. Nobody said them by hand, so what is worked out wins. */
  asked: Set<string>;
  /** Whether what was asked for wins after all, because nobody could be found where it is worked out like that. */
  isFirm: boolean;
  /** What others say of this one, although it was not finished when they asked. */
  told: Map<string, unknown>;
  /** What came out the last time, for a circle in which somebody said something wrong. */
  last: Draft | null;
  /** Whom it needed the last time. They went away together with it, and somebody may still have their ids. */
  lost: Need[];
  /** Whom a function was given to look at. They are made again and are who they were, so nobody else may take their ids. */
  shown: Entry[];
  /** By their kind and their id. */
  heard: Map<Entity, Map<unknown, Heard>>;
  /** Whether something was said of somebody who was there already in another place, and looked different there. */
  isTorn: boolean;
  /** What each function was shown and what it said, by its position. It is asked once, because the next time it would be shown what it said itself. */
  answers: Map<number, Answer>;
  experience: Experience;
};
