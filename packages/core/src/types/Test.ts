/**
 * What the shared suites need of a test runner. `test` of Vitest, Jest, Bun and Node all fit.
 *
 * @example
 * ```ts
 * import { test } from "vitest";
 *
 * sweep({ test, faux, from: schemas });
 * ```
 */
export type Test = (name: string, run: () => void, timeout?: number) => void;
