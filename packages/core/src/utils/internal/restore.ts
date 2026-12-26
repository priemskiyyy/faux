import type { Known } from "src/types/internal/Known";
import type { Need } from "src/types/internal/Need";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Shape } from "src/types/Shape";
import { findTaken } from "src/utils/internal/findTaken";
import { holdsAny } from "src/utils/internal/holdsAny";
import { isPlain } from "src/utils/internal/isPlain";
import { isSame } from "src/utils/internal/isSame";
import { keepWrap } from "src/utils/internal/keepWrap";
import type { Judge } from "src/utils/internal/Judge";
import { listObjects } from "src/utils/internal/listObjects";
import type { View } from "src/utils/internal/View";

type Options = {
  view: View;
  judge: Judge;
  shape: Shape;
  /** What `about` said of the union that this is a member of. */
  around: Known | null;
  /** What came out of the first try, which its rule did not take. */
  first: unknown;
  last: unknown;
  /** Whom one of the two belongs to. */
  needs: Need[];
  /** Whether this field has to stay as it is in the last one. */
  isFixed: (name: string) => boolean;
  isRight: (value: PlainObject) => boolean;
};

/** A rule asks for something in two fields, and a new try changes all of them. So each field goes back to what it was at first, wherever the rule still takes the whole. That is why the smallest one is small in everything else, and why the password is only in the two fields that have to be the same. */
export const restore = ({
  view,
  judge,
  shape,
  around,
  first,
  last,
  needs,
  ...rest
}: Options) => {
  const { isFixed, isRight } = rest;
  const states = listObjects(shape);

  const own = [shape, ...states].map((one) => view.getKnown(one));
  const known = [around, ...own];
  const links = new Set(known.flatMap((one) => [...(one?.links.keys() ?? [])]));

  // What is worked out from the rest would not be right any more.
  const isWorkedOut = known.some((one) => (one?.fields.size ?? 0) > 0);

  if (isWorkedOut || !isPlain(first) || !isPlain(last)) {
    return last;
  }

  // Whom somebody belonged to in the first try is not there any more.
  const ids = needs.map(({ id }) => id);

  /** A name can be written like the id next to it, because a rule may ask for that. It leads to nobody all the same. */
  const isText = (name: string, value: unknown) =>
    typeof value === "string" &&
    !links.has(name) &&
    !findTaken(shape, name).some((one) => view.isIdOfOther(one, name));

  const names = new Set([
    ...states.flatMap(({ fields }) => fields.map(({ name }) => name)),
    ...Object.keys(last),
  ]);

  const goBack = (now: PlainObject, name: string) => {
    const both = [now[name], first[name]];
    const linked = both.filter((one) => !isText(name, one));

    if (isFixed(name) || holdsAny(linked, ids) || isSame(both[0], both[1])) {
      return now;
    }

    // In the order of the schema, whatever was there before.
    const next: PlainObject = keepWrap(
      now,
      Object.fromEntries(
        [...names].flatMap((one) => {
          const from = one === name ? first : now;

          if (!Object.hasOwn(from, one)) {
            return [];
          }

          return [[one, from[one]]];
        }),
      ),
    );

    // A schema may say nothing about a field that only another state has.
    if (judge.canHold(shape, next, "") && isRight(next)) {
      return next;
    }

    return now;
  };

  return [...names].reduce(goBack, last);
};
