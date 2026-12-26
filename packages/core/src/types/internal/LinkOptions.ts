import type { Needs } from "src/types/internal/Needs";
import type { PlainObject } from "src/types/internal/PlainObject";

export type LinkOptions = {
  id: unknown;
  /** What was said of it by hand. What is said of a customer is true of the real one too. */
  said: PlainObject;
  needs: Needs;
  /** What a new one has to have besides, where nobody says something else. */
  wish: PlainObject;
  /** Whether a wish is true of a new one even where something else would be worked out. */
  isFirm: boolean;
  /** Whether somebody has, wherever there is a wish, something that the part can say, too. */
  isRight: (row: unknown) => boolean;
  /** Somebody asked for one here, even if it was only with `{}`. Then a circle is no reason to leave it out. */
  isWanted: boolean;
  /** The ids that are in the same set already, where it needs another one. */
  taken: unknown[];
  /** Another one for every new try. */
  salt: string;
};
