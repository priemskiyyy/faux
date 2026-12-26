import type { At } from "src/types/At";
import type { Literal } from "src/types/internal/Literal";
import type { Keys } from "src/types/Keys";

/** The fields that list what they can hold, such as a status. */
export type Listed<T> = {
  [Key in Keys<T>]: [Literal<At<T, Key>>] extends [never] ? never : Key;
}[Keys<T>];
