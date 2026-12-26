import type { ListShape } from "src/types/internal/ListShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";

/** What says how to make the real thing of a plain object or a plain list. Inside, everything is plain, so ids, parts and rules need to know nothing of classes and sets. */
export const WRAPS = new WeakMap<object, ListShape | ObjectShape>();
