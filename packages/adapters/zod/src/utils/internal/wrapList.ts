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
    if (!isReal(value)) {
      return null;
    }

    return [...value];
  },
});
