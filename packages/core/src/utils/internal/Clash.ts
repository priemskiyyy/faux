import type { FauxErrorOptions } from "src/types/FauxErrorOptions";
import type { Frame } from "src/types/internal/Frame";
import { DeadEnd } from "src/utils/internal/DeadEnd";

/** Somebody who is still being made cannot have this part of them, so it is their turn to become another one. Whoever needs that part would only try in vain. */
export class Clash extends DeadEnd {
  frame;

  constructor(options: FauxErrorOptions, frame: Frame) {
    super(options);

    this.frame = frame;
  }
}
