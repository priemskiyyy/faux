import { wrapList } from "src/utils/internal/wrapList";

export const SET = wrapList({
  kind: "set",
  close: (items) => new Set(items),
  isReal: (value) => value instanceof Set,
});
