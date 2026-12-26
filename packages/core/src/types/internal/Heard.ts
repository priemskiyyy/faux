import type { PlainObject } from "src/types/internal/PlainObject";

/** What is known of somebody with an id who has several places in one fake. */
export type Heard = {
  /** What was said by hand, in any of these places. */
  said: PlainObject;
  /** What a later place needed them to be the last time. Nobody said it, so it gives way to everything else. */
  wish: PlainObject;
};
