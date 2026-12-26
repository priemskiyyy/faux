import type { Entity } from "src/types/internal/Entity";
import { isHeldAs } from "src/utils/internal/isHeldAs";
import { isInside } from "src/utils/internal/isInside";
import { isTakenFrom } from "src/utils/internal/isTakenFrom";
import { listObjects } from "src/utils/internal/listObjects";
import { toWords } from "src/utils/internal/toWords";

/** Something that only points to somebody says nothing else of them. */
const hasOnlyId = ({ shape }: Entity) =>
  listObjects(shape).every(({ fields }) =>
    fields.every(({ name }) => name === "id"),
  );

/** Whether one of two with the same id schema is only a part of the other one: one of its states, or `CustomerRef`, which has the id and the name of `Customer`. */
export const isPartOfKind = (one: Entity, kind: Entity) => {
  if (one === kind) {
    return false;
  }

  if (listObjects(kind.shape).some(({ key }) => key === one.shape.key)) {
    return true;
  }

  // Two kinds may share the schemas of their names and ids, and one of them has more. So what it is called has to say it, too.
  const [words, wanted] = [toWords(one.name), toWords(kind.name)];
  const isNamed = ` ${words.join(" ")} `.includes(` ${wanted.join(" ")} `);

  if (!isNamed || words.length === wanted.length) {
    return false;
  }

  // Two that have nothing but an id are two kinds, whatever they are called.
  if (hasOnlyId(one)) {
    return !hasOnlyId(kind);
  }

  // A `ProjectTag` in `project.tags` is a tag, although it has nothing that a project does not have.
  const rest = words.filter((word) => !wanted.includes(word)).join(" ");

  if (isHeldAs(kind.shape, one.shape, rest)) {
    return false;
  }

  return isInside(one.shape, kind) && isTakenFrom(one.shape, kind);
};
