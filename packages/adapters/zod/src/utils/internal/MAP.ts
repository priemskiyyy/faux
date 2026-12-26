import { isPair } from "src/utils/internal/isPair";
import { wrapList } from "src/utils/internal/wrapList";

/** From a list of pairs. */
export const MAP = wrapList({
  kind: "map",
  close: (pairs) => new Map(pairs.filter(isPair)),
  isReal: (value) => value instanceof Map,
});
