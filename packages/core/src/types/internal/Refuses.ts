import type { Primitive } from "src/types/internal/Primitive";

/** `true` where something was said that this member of a union cannot hold. What may be `undefined` says nothing, and what is inside of another object does not tell the members apart. */
export type Refuses<T, Said> = {
  [Key in keyof Said]: undefined extends Said[Key]
    ? false
    : Key extends keyof T
      ? [Said[Key]] extends [Primitive]
        ? [Said[Key] & T[Key]] extends [never]
          ? true
          : false
        : false
      : true;
}[keyof Said];
