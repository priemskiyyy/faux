import type { SchemaAST } from "effect";
import { Chunk, HashMap, HashSet } from "effect";
import type { Holder } from "src/types/internal/Holder";
import { isObject } from "src/utils/internal/isObject";
import { isPair } from "src/utils/internal/isPair";
import { MAP } from "src/utils/internal/MAP";
import { REDACTED } from "src/utils/internal/REDACTED";
import { SET } from "src/utils/internal/SET";
import { SOME } from "src/utils/internal/SOME";
import { wrapList } from "src/utils/internal/wrapList";

const HOLDERS = new Map<unknown, Holder>([
  ["effect/schema/ReadonlySet", { holds: "many", wrap: SET }],
  ["effect/schema/ReadonlyMap", { holds: "pairs", wrap: MAP }],
  [
    "effect/schema/HashSet",
    {
      holds: "many",
      wrap: wrapList({
        kind: "hash set",
        close: (items) => HashSet.fromIterable(items),
        isReal: HashSet.isHashSet,
      }),
    },
  ],
  [
    "effect/schema/HashMap",
    {
      holds: "pairs",
      wrap: wrapList({
        kind: "hash map",
        close: (pairs) => HashMap.fromIterable(pairs.filter(isPair)),
        isReal: HashMap.isHashMap,
      }),
    },
  ],
  [
    "effect/schema/Chunk",
    {
      holds: "many",
      wrap: wrapList({
        kind: "chunk",
        close: (items) => Chunk.fromIterable(items),
        isReal: Chunk.isChunk,
      }),
    },
  ],
  // From a list of one, so that what is inside has the name of the field.
  ["effect/schema/Option", { holds: "maybe", wrap: SOME }],
  ["effect/schema/Redacted", { holds: "one", wrap: REDACTED }],
]);

/** What a set, a map and the like are made from. Effect says itself what they are. */
export const findHolder = ({ annotations }: SchemaAST.AST) => {
  const said = annotations?.["representation"];

  return HOLDERS.get(isObject(said) ? said["id"] : null) ?? null;
};
