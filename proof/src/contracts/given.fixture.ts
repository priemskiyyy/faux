import type { Deep, OutputOf, Scene } from "@priemskiyyy/faux";
import type { Order } from "src/sample/shop";

// The contracts are about types alone, and never run.
export declare const given: Scene;

/** What somebody may say of an order without knowing which one it is. */
export declare const said: {
  either: "OPEN" | "PAID";
  maybe: "PAID" | undefined;
  wide: Deep<OutputOf<typeof Order>>;
};

/** So that a value of a contract is used, and its type is read. */
export declare const use: (...values: unknown[]) => void;
