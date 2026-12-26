import type { Kind } from "src/model/Kind";

/** What a test does in a scene. A number says which one of those that are there, wrapped around, and `null` says nothing. */
export type Step =
  | { is: "make"; kind: Kind; name: string | null }
  | { is: "share"; kind: Kind; name: string | null }
  | { is: "rename"; kind: Kind; which: number; name: string }
  | {
      is: "order";
      customer: number | null;
      name: string | null;
      product: number | null;
      note: string | null;
    }
  // The same order, a moment later.
  | {
      is: "reorder";
      which: number;
      customer: number | null;
      name: string | null;
      note: string | null;
    }
  // These two leave nothing behind.
  | { is: "break" }
  | { is: "fail" };
