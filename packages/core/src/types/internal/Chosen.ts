import type { Refuses } from "src/types/internal/Refuses";

/** The members of a union that can hold what you say: of all orders, the paid ones. */
export type Chosen<T, Said> = T extends unknown
  ? true extends Refuses<T, Said>
    ? never
    : T
  : never;
