import type { Deep } from "src/types/Deep";
import type { Chosen } from "src/types/internal/Chosen";
import type { Primitive } from "src/types/internal/Primitive";
import type { Keys } from "src/types/Keys";

/** What you say, and which member of a union it is. TypeScript reads `Said` from the plain values. Everything deeper is left to `Deep`, because only there a typo is an error. */
export type Telling<T, Said> = Deep<T> &
  NoFunction & {
    [Key in keyof Said]: Key extends Keys<Chosen<T, Said>>
      ? Said[Key] extends Primitive
        ? Said[Key]
        : unknown
      : never;
  };

/** Only functions have this one. Without it, TypeScript takes a function for an object with nothing in it. */
type NoFunction = { [Symbol.hasInstance]?: never };
