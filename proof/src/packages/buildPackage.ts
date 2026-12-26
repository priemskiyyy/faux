import type { Schema } from "@priemskiyyy/faux";
import { assertUnreachable } from "src/assertUnreachable";
import { buildLeaf } from "src/packages/buildLeaf";
import type { Builder } from "src/packages/types/Builder";
import type { BuiltKind } from "src/packages/types/BuiltKind";
import type { BuiltPackage } from "src/packages/types/BuiltPackage";
import type { Field } from "src/packages/types/Field";
import type { KindPlan } from "src/packages/types/KindPlan";
import type { LinkPlan } from "src/packages/types/LinkPlan";
import type { PackagePlan } from "src/packages/types/PackagePlan";
import type { Ref } from "src/packages/types/Ref";

const NAMES = [
  "Customer",
  "Order",
  "Product",
  "Invoice",
  "Folder",
  "Team",
  "Person",
  "Ticket",
  "Place",
];

const getName = (at: number) => NAMES[at % NAMES.length] ?? "";

const toFieldName = (word: LinkPlan["word"], name: string) => {
  if (word === "") {
    return `${name.charAt(0).toLowerCase()}${name.slice(1)}`;
  }

  return `${word}${name}`;
};

type Target<One> = {
  name: string;
  id: One;
  /** The fields that lead to nobody. */
  own: Field<One>[];
  /** The id and the own fields, which is what others have of it. */
  part: One;
  row: One | null;
};

const buildLink = <One extends Schema>(
  { as, word }: LinkPlan,
  { name, id, part, row }: Target<One>,
  builder: Builder<One>,
): Field<One> & { ref: Ref } => {
  const field = toFieldName(word, name);

  const to = toFieldName("", name);

  const toRef = (path: string[], { isRow }: Pick<Ref, "isRow">): Ref => ({
    path,
    field: path
      .filter((step) => step !== "id")
      .join("")
      .replace("*", "[]"),
    to,
    isRow,
  });

  const singleId = {
    name: `${field}Id`,
    isOptional: as === "optional id",
    ref: toRef([`${field}Id`], { isRow: false }),
  };

  if (as === "id" || as === "optional id") {
    return { ...singleId, schema: id };
  }

  if (as === "nullable id") {
    return { ...singleId, schema: builder.nullable(id) };
  }

  if (as === "maybe id") {
    return { ...singleId, schema: builder.maybe(id) };
  }

  if (as === "ids" || as === "ids of a set") {
    return {
      name: `${field}Ids`,
      schema: as === "ids" ? builder.list(id, 0, 3) : builder.set(id, 0, 3),
      isOptional: false,
      ref: toRef([`${field}Ids`, "*"], { isRow: false }),
    };
  }

  if (as === "ids of a map") {
    return {
      name: `${field}Ids`,
      schema: builder.map(id, builder.simple("choice", 0, 0)),
      isOptional: false,
      ref: {
        path: [`${field}Ids`, "*", "0"],
        field: `${field}Ids[key]`,
        to,
        isRow: false,
      },
    };
  }

  if (as === "parts" || as === "parts of a set") {
    return {
      name: `${field}s`,
      schema:
        as === "parts" ? builder.list(part, 1, 3) : builder.set(part, 1, 3),
      isOptional: false,
      ref: toRef([`${field}s`, "*", "id"], { isRow: false }),
    };
  }

  if (as === "parts by id") {
    const ref = toRef([`${field}s`, "*", "id"], { isRow: false });

    return {
      name: `${field}s`,
      schema: builder.map(id, part),
      isOptional: false,
      ref: { ...ref, path: [`${field}s`, "*", "1", "id"] },
    };
  }

  if (as === "row" && row !== null) {
    return {
      name: field,
      schema: row,
      isOptional: false,
      ref: toRef([field, "id"], { isRow: true }),
    };
  }

  const single = {
    name: field,
    isOptional: false,
    ref: toRef([field, "id"], { isRow: false }),
  };

  if (as === "nullable part") {
    return { ...single, schema: builder.nullable(part) };
  }

  if (as === "maybe part") {
    return { ...single, schema: builder.maybe(part) };
  }

  // Nobody can be a part of themselves as a whole, so there it is a part, too.
  if (as === "part" || as === "row") {
    return { ...single, schema: part };
  }

  return assertUnreachable(as);
};

const buildPart = <One extends Schema>(
  { states }: KindPlan,
  fields: Field<One>[],
  builder: Builder<One>,
) => {
  if (states === "none" || states === "hidden") {
    return builder.object(fields);
  }

  if (states === "same") {
    return builder.states(fields);
  }

  if (states === "loose") {
    const status = builder.oneOf(["ON", "OFF"]);
    const light = builder.oneOf(["RED", "GREEN"]);

    return builder.object([
      ...fields,
      { name: "status", schema: status, isOptional: false },
      { name: "light", schema: light, isOptional: false },
    ]);
  }

  return assertUnreachable(states);
};

const isOpenRow = ({ states, isClass, isOpen }: KindPlan) =>
  states === "none" && !isClass && isOpen;

const buildRow = <One extends Schema>(
  plan: KindPlan,
  name: string,
  fields: Field<One>[],
  builder: Builder<One>,
) => {
  if (plan.states !== "none") {
    return builder.states(fields);
  }

  if (plan.isClass) {
    return builder.classOf(name, fields);
  }

  if (isOpenRow(plan)) {
    return builder.open(fields);
  }

  return builder.object(fields);
};

/** Two links may have the same name, and then the first one counts. */
const isFirst = <Named extends { name: string }>(
  { name }: Named,
  at: number,
  all: Named[],
) => all.findIndex((other) => other.name === name) === at;

/** Schemas that are what a plan says. Built twice, they are equal and nothing more, like in two runs of a test. */
export const buildPackage = <One extends Schema>(
  { isTree, isShared, hasIds, hasRefs, kinds }: PackagePlan,
  builder: Builder<One>,
): BuiltPackage => {
  const shared = builder.id("text");

  const targets = kinds.map((plan, at): Target<One> => {
    const own = plan.fields.map(({ of, isOptional }, index) => ({
      name: `own${index}`,
      schema: buildLeaf(of, builder),
      isOptional,
    }));

    // Written by hand, a part has schemas of its own. Then nobody knows that it is one, if it is exported.
    const strict = plan.fields.map(({ of }, index) => ({
      name: `own${index}`,
      schema:
        of.is === "nullable" && !hasRefs
          ? buildLeaf(of.of, builder)
          : (own[index]?.schema ?? buildLeaf(of, builder)),
      isOptional: false,
    }));

    const id = isShared ? shared : builder.id(plan.id);

    const fields = [
      { name: "id", schema: id, isOptional: false },
      ...(plan.isStrict ? strict : own),
    ];

    const part = buildPart(plan, fields, builder);

    return { name: getName(at), id, own, part, row: null };
  });

  const from = new Map<string, One>();

  const built = kinds.map((plan, at): BuiltKind => {
    const reach = targets.slice(0, isTree ? at : kinds.length);

    const links = plan.links
      .flatMap((link) =>
        reach
          .slice(link.to % Math.max(1, reach.length))
          .slice(0, 1)
          .map((target) => buildLink(link, target, builder)),
      )
      .filter(isFirst);

    const added = [plan.added ?? []].flat().map(({ of, isOptional }) => ({
      name: "added",
      schema: buildLeaf(of, builder),
      isOptional,
    }));

    const target = targets[at];

    if (target === undefined) {
      throw new TypeError("Every kind is a target.");
    }

    const { name, id, own, part } = target;

    const fields = [
      { name: "id", schema: id, isOptional: false },
      ...own,
      ...added,
      ...links,
    ];

    const schema = buildRow(plan, name, fields, builder);

    target.row = schema;

    if (hasIds) {
      from.set(`${name}Id`, id);
    }

    if (hasRefs) {
      from.set(`${name}Ref`, part);
    }

    from.set(name, schema);

    return {
      name: toFieldName("", name),
      schema,
      refs: links.map(({ ref }) => ref),
      own: own.map((field) => field.name),
      more: isOpenRow(plan) ? { more: [plan.id] } : {},
      isRight: (value) => builder.isRight(schema, value),
      canBeShown: (value) => builder.isRight(part, value),
    };
  });

  return {
    read: builder.read,
    from: Object.fromEntries(from),
    kinds: built,
    isTree,
  };
};
