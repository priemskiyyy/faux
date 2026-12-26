import type { Entity } from "src/types/internal/Entity";
import type { Origin } from "src/types/internal/Origin";
import type { Shape } from "src/types/Shape";
import { findTaken } from "src/utils/internal/findTaken";
import { isPlain } from "src/utils/internal/isPlain";
import type { Ledger } from "src/utils/internal/Ledger";
import { keepWrap } from "src/utils/internal/keepWrap";
import { listObjects } from "src/utils/internal/listObjects";
import type { View } from "src/utils/internal/View";

type Options = {
  origins: WeakMap<object, Origin>;
  ledger: Ledger;
  view: View;
  shape: Shape;
  name: string;
  link: Entity | null;
  isRoot: boolean;
};

const joinShapes = (of: Shape[]): Shape => ({ key: of, is: "union", of });

/** Two things that were said, one after the other: the later one wins, field by field, and a list as a whole. */
export const joinSaid = (
  first: unknown,
  second: unknown,
  { isRoot, ...options }: Options,
): unknown => {
  const { origins, ledger, view, shape, name: field, link } = options;

  if (!isPlain(first) || !isPlain(second) || origins.has(second)) {
    return second;
  }

  const origin = origins.get(first);

  const isLinked = (owner: Entity) =>
    owner === link ||
    listObjects(shape).some((one) => view.findOwner(one, field) === owner);

  const row =
    origin !== undefined && isLinked(origin.entity)
      ? ledger.find(origin.entity, origin.id)
      : null;

  // Of one that was made only its id counts here. The rest is read again, because it may be another by now.
  const before = row === null ? first : { id: row.id };

  const isAnother =
    before.id !== undefined &&
    second.id !== undefined &&
    before.id !== second.id;

  // Another id is somebody else, and nothing that was said of the first one is true of them.
  if (!isRoot && isAnother) {
    return second;
  }

  const joined = new Map(Object.entries(before));

  for (const [name, value] of Object.entries(second)) {
    const said = view.getKnown(shape)?.links.get(name);

    const inner = {
      ...options,
      shape: joinShapes(findTaken(shape, name)),
      name,
      link: said === undefined ? null : view.getKind(said),
      isRoot: false,
    };

    joined.set(name, joinSaid(joined.get(name), value, inner));
  }

  return keepWrap(first, Object.fromEntries(joined));
};
