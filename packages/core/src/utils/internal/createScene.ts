import type { Entity } from "src/types/internal/Entity";
import type { Mode } from "src/types/internal/Mode";
import type { Values } from "src/types/Values";
import { breakField } from "src/utils/internal/breakField";
import { close } from "src/utils/internal/close";
import { isIdentity } from "src/utils/internal/isIdentity";
import { isMet } from "src/utils/internal/isMet";
import { isPlain } from "src/utils/internal/isPlain";
import { Judge } from "src/utils/internal/Judge";
import { listObjects } from "src/utils/internal/listObjects";
import { listValues } from "src/utils/internal/listValues";
import { Maker } from "src/utils/internal/Maker";
import type { Registry } from "src/utils/internal/Registry";
import { toScene } from "src/utils/internal/toScene";
import { View } from "src/utils/internal/View";
import { WRAPS } from "src/utils/internal/WRAPS";

type Options = { registry: Registry; values: Values[]; seed: number };

export const createScene = ({ registry, values, seed }: Options) => {
  const view = new View(registry);
  const maker = new Maker({ view, values, seed });
  const { ledger } = maker;

  const makeIn =
    (mode: Mode) =>
    (schema: unknown, ...given: unknown[]) => {
      const entity = view.getEntity(schema);

      return close(entity.shape, maker.make(entity, given, mode).value);
    };

  const make = makeIn("usual");

  const many = (schema: unknown, count: number, ...given: unknown[]) =>
    maker.keepAll(() =>
      Array.from({ length: count }, () => make(schema, ...given)),
    );

  const every = (schema: unknown, field: string, ...given: unknown[]) => {
    const { shape } = view.getEntity(schema);

    return maker.keepAll(() =>
      Object.fromEntries(
        listValues(shape, field).map((value) => [
          value,
          // Last, too, because one that was made has a value there already.
          make(schema, { [field]: value }, ...given, { [field]: value }),
        ]),
      ),
    );
  };

  const broken = (schema: unknown, ...given: unknown[]) => {
    const entity = view.getEntity(schema);
    const right = maker.look(entity, given);

    // With a wrong value in it, a class makes no instance at all.
    if (!isPlain(right) || WRAPS.has(right)) {
      return {};
    }

    const judge = new Judge(view, new WeakMap());

    // Only the fields of the state that this one is in.
    const [shape] = judge.getOrigin(listObjects(entity.shape), right, "");
    const names = shape?.fields.map(({ name }) => name) ?? [];

    return Object.fromEntries(
      names.flatMap((name) => {
        const one = breakField(entity, right, name);

        if (one === null) {
          return [];
        }

        return [[name, one]];
      }),
    );
  };

  const share = (schema: unknown, ...given: unknown[]) =>
    maker.keepAll(() => {
      const entry = maker.make(view.getEntity(schema), given, "usual");

      maker.share(entry);

      return close(entry.entity.shape, entry.value);
    });

  /** The orders that are paid right now, where somebody asks for a paid one. */
  const listInState = (state: Entity, kind: Entity) => {
    const states = state === kind ? [] : listObjects(kind.shape);

    if (!states.some(({ key }) => key === state.shape.key)) {
      return ledger.getAll(state);
    }

    const judge = new Judge(view, new WeakMap());

    return ledger.getAll(kind).filter(({ value }) => {
      // Two states may have the same fields, and only a rule tells one from the other.
      const possible = states.filter((one) => isMet(one, value));

      return judge
        .getOrigin(possible, value, "")
        .some(({ key }) => key === state.shape.key);
    });
  };

  const made = (schema: unknown) =>
    listInState(view.getEntity(schema), view.getKind(schema)).map(
      ({ entity, value }) => close(entity.shape, value),
    );

  const all = () =>
    ledger.getInOrder().flatMap(({ entity, id, value }) => {
      if (isIdentity(id)) {
        const { name, schema, shape } = entity;

        return [{ name, schema, value: close(shape, value) }];
      }

      return [];
    });

  return toScene({
    make: Object.assign(make, {
      many,
      every,
      smallest: makeIn("smallest"),
      largest: makeIn("largest"),
      broken,
    }),
    share,
    made: Object.assign(made, { all }),
  });
};
