import type { Entity } from "src/types/internal/Entity";
import type { Frame } from "src/types/internal/Frame";
import type { Linked } from "src/types/internal/Linked";
import type { LinkOptions } from "src/types/internal/LinkOptions";
import type { Origin } from "src/types/internal/Origin";
import type { Values } from "src/types/Values";
import type { Budget } from "src/utils/internal/Budget";
import type { Ledger } from "src/utils/internal/Ledger";
import type { View } from "src/utils/internal/View";

/** What one try needs of the scene around it. */
export type Workplace = {
  view: View;
  ledger: Ledger;
  budget: Budget;
  origins: WeakMap<object, Origin>;
  values: Values[];
  frame: Frame;
  /** Whether one of these can be linked now, without a circle and without a chain that is too long. */
  isOpen: (entity: Entity) => boolean;
  /** Whether there is one with this id, or one that is being made. */
  isTaken: (entity: Entity, id: unknown) => boolean;
  /** Whether a function was shown somebody with this id. */
  isShown: (entity: Entity, id: unknown) => boolean;
  /** The one with this id that is still being made, and can become another one. */
  findOpen: (entity: Entity, id: unknown) => Frame | null;
  /** Whether somebody with this id was there in the last round of a circle, and is not any more. */
  isLost: (entity: Entity, id: unknown) => boolean;
  /** Whether somebody who is there, or who is being made, is or can become what a part of them needs. */
  isFitting: (
    entity: Entity,
    id: unknown,
    options: Pick<LinkOptions, "needs" | "wish" | "isRight">,
  ) => boolean;
  /** The one that everything here belongs to, if there is one. */
  getShared: (entity: Entity) => unknown;
  link: (entity: Entity, options: LinkOptions) => Linked;
};
