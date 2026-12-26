import type { Deep } from "src/types/Deep";
import type { Work } from "src/types/Work";

/** Changes, one after the other, and at the end a function of what they made. */
export type Ending<T> = [...Deep<T>[], Work<T>];
