import type { Needs } from "src/types/internal/Needs";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { RowState } from "src/types/internal/RowState";
import type { Shape } from "src/types/Shape";
import { findFields } from "src/utils/internal/findFields";
import { isIdShape } from "src/utils/internal/isIdShape";
import { listIds } from "src/utils/internal/listIds";
import { listLiterals } from "src/utils/internal/listLiterals";
import { listObjects } from "src/utils/internal/listObjects";

type Field = ObjectShape["fields"][number];

type Pair = { field: Field; place: Field };

/** A field of a part that the row has, too. */
type Common = {
  field: Field;
  /** Whether a part takes everything that a row can have here, so that any row will do. */
  isOpen: boolean;
};

const isOneOf = (shape: Shape, value: unknown): boolean => {
  if (shape.is === "union") {
    return shape.of.some((one) => isOneOf(one, value));
  }

  if (shape.is === "value") {
    return shape.fits(value);
  }

  return shape.is === "literal" && shape.value === value;
};

const canBe = ({ shape, isOptional }: Field, value: unknown) => {
  if (isOptional && value === undefined) {
    return true;
  }

  return isOneOf(shape, value);
};

const findPlace = (state: ObjectShape, { name }: Field) =>
  state.fields.find((field) => field.name === name);

/** Whether a part speaks of the row here. The two may call different things the same, and then the part has it alone. */
const isOfRow = (field: Field, states: ObjectShape[]) => {
  const places = states.flatMap((state) => findPlace(state, field) ?? []);
  const literals = listLiterals(field.shape);

  if (literals === null) {
    return places.length > 0;
  }

  return places.some((place) =>
    literals.some((value) => isOneOf(place.shape, value)),
  );
};

const isOpen = (field: Field, states: ObjectShape[]) => {
  const values = listLiterals(field.shape);

  if (values === null) {
    return true;
  }

  return states.every((state) => {
    const place = findPlace(state, field);

    if (place === undefined) {
      return field.isOptional;
    }

    return listLiterals(place.shape)?.every((one) => values.includes(one));
  });
};

const listShared = ({ field, place }: Pair) =>
  [...(listLiterals(field.shape) ?? []), undefined].filter(
    (value) => canBe(field, value) && canBe(place, value),
  );

/** What a row may have here, and the part may not. */
const listRefused = ({ field, place }: Pair) =>
  [undefined, null].filter(
    (value) => canBe(place, value) && !canBe(field, value),
  );

/** An id says something of its row only where every kind has its own. */
const listParts = (owner: Shape, shape: Shape): ObjectShape[] => {
  if (!isIdShape(shape)) {
    return listObjects(shape);
  }

  if (listIds(owner).length < 2) {
    return [];
  }

  const id = { name: "id", shape, isOptional: false };

  return [{ key: shape.key, is: "object", fields: [id], fits: () => true }];
};

/** Where every dog has its own kind of id, only a dog can have this one. */
const hasSameId = (part: ObjectShape, state: ObjectShape) =>
  findFields(part, "id").some(({ key }) =>
    findFields(state, "id").some((id) => id.key === key),
  );

/** Whether a field alone tells two states apart: no card is of the type of cash. */
const isApart = (field: Field, other: ObjectShape) => {
  const place = findPlace(other, field);
  const values = listLiterals(field.shape);

  if (values === null || field.isOptional || place === undefined) {
    return false;
  }

  return values.every((value) => !canBe(place, value));
};

/** What a state has to be like for a part with these fields, or `null` if that part cannot be one of this state. */
const toNeed = (fields: Common[], state: ObjectShape) => {
  const need: RowState = { values: new Map(), refused: new Map() };

  for (const { field, ...rest } of fields) {
    const place = findPlace(state, field);

    // A part that says the last four digits is none of a payment in cash.
    if (place === undefined && !field.isOptional) {
      return null;
    }

    if (place === undefined) {
      continue;
    }

    need.refused.set(field.name, listRefused({ field, place }));

    if (rest.isOpen) {
      continue;
    }

    const shared = listShared({ field, place });

    if (shared.length === 0) {
      return null;
    }

    need.values.set(field.name, shared);
  }

  return need;
};

/** What the owner of a part has to be like. Only what one state of it has together counts: no channel is a chat and has the icon of a link. */
export const listNeeds = (owner: Shape, shape: Shape): Needs => {
  const states = listObjects(owner);

  return listParts(owner, shape).flatMap((part) => {
    const fields = part.fields.flatMap((field): Common[] => {
      if (!isOfRow(field, states)) {
        return [];
      }

      return [{ field, isOpen: isOpen(field, states) }];
    });

    const same = states.filter((state) => hasSameId(part, state));

    const all = states.map((state) => {
      const isOther = same.length > 0 && !same.includes(state);

      return { state, need: isOther ? null : toNeed(fields, state) };
    });

    const others = all.filter(({ need }) => need === null);

    return all.flatMap(({ state, need }) => {
      if (need === null) {
        return [];
      }

      // The part itself may not say in which state its row is.
      const marks = state.fields.flatMap((field): [string, unknown[]][] => {
        const values = listLiterals(field.shape);
        const isMark = others.some((other) => isApart(field, other.state));

        if (values === null || !isMark) {
          return [];
        }

        return [[field.name, values]];
      });

      return [{ ...need, values: new Map([...marks, ...need.values]) }];
    });
  });
};
