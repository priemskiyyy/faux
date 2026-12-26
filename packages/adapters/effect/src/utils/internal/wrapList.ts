import type { Wrap } from "src/types/internal/Wrap";

/** For everything that gives back its items one by one. */
export const wrapList = <Real extends Iterable<unknown>>({
  kind,
  close,
  isReal,
}: {
  kind: string;
  close: (items: unknown[]) => Real;
  isReal: (value: unknown) => value is Real;
}): Wrap<"list"> => ({
  kind,
  close,
  open: (value) => {
    // A copy of `structuredClone` still says what it was, but has lost the way to its items.
    if (!isReal(value) || typeof value[Symbol.iterator] !== "function") {
      return null;
    }

    return [...value];
  },
});
