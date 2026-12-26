import type { Single } from "src/types/internal/Single";

/**
 * Makes one, and from now on everything in this scene that belongs to one of its kind belongs to this one.
 *
 * @example
 * ```ts
 * share(Workspace, { name: "Acme" });
 * ```
 */
export type Share = Single;
