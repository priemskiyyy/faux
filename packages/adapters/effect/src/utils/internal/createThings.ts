import type { Hint } from "@priemskiyyy/faux";
import { BigDecimal, Duration } from "effect";

/** One of each kind that a schema of Effect may be there for. The schema takes the one it knows. */
export const createThings = ({ name, index }: Hint): unknown[] => [
  ...(typeof URL === "undefined"
    ? []
    : [new URL(`https://example.test/${index}`)]),
  Duration.minutes(index),
  BigDecimal.fromBigInt(BigInt(index)),
  Uint8Array.of(index % 256),
  new Set(),
  new Map(),
  new Error(`${name} ${index}`),
  new RegExp(name),
  { [name]: index },
];
