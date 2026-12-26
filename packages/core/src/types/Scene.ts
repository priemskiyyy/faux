import type { Made } from "src/types/Made";
import type { Make } from "src/types/Make";
import type { Share } from "src/types/Share";

/**
 * A small world of its own, one for each test. Two scenes never know of each other.
 *
 * @example
 * ```ts
 * const { make, share, made } = faux.scene();
 * ```
 */
export type Scene = {
  make: Make;
  share: Share;
  made: Made;
};
