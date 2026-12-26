import type { FauxErrorOptions } from "src/types/FauxErrorOptions";
import type { Frame } from "src/types/internal/Frame";
import { FauxError } from "src/utils/FauxError";

/** A function in `about` worked out something that its schema does not take. With other lines the total may be right, so whoever has the field tries again. */
export class Mistake extends FauxError {
  frame;

  constructor(options: FauxErrorOptions, frame: Frame) {
    super(options);

    this.frame = frame;
  }
}
