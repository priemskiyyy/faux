import type { Claim } from "src/types/internal/Claim";
import type { Entity } from "src/types/internal/Entity";
import type { Trace } from "src/types/internal/Trace";
import type { Shape } from "src/types/Shape";
import { isIdName } from "src/utils/internal/isIdName";
import { isIdShape } from "src/utils/internal/isIdShape";
import { isInside } from "src/utils/internal/isInside";
import { compareNames } from "src/utils/internal/compareNames";
import { isNamedAfter } from "src/utils/internal/isNamedAfter";
import { isPartOfKind } from "src/utils/internal/isPartOfKind";
import { isTakenFrom } from "src/utils/internal/isTakenFrom";
import { listIds } from "src/utils/internal/listIds";
import { toPlainName } from "src/utils/internal/toPlainName";
import { toWords } from "src/utils/internal/toWords";

/** What is written like this is an id, whatever its field is called. */
const ID_FORMATS = new Set([
  "uuid",
  "guid",
  "cuid",
  "cuid2",
  "ulid",
  "nanoid",
  "xid",
  "ksuid",
]);

/** So many are named, because a package can have a hundred that share an id. */
const NAMED = 3;

const toNames = (entities: Entity[]) => {
  const names = entities.map(({ name }) => name);
  const others = names.length - NAMED;

  if (others > 0) {
    return `${names.slice(0, NAMED).join(", ")} and ${others} others`;
  }

  if (names.length < 2) {
    return names.join("");
  }

  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};

const hasIdFormat = (shape: Shape) =>
  shape.is === "value" && ID_FORMATS.has(shape.format ?? "");

const hasOneId = (shape: Shape) => listIds(shape).length < 2;

const toOwn = (owner: Entity): Trace => ({
  owner,
  because: `it is the id of ${owner.name}`,
});

/** Several kinds have this id schema, or one kind and something else. */
const toDoubt = ({ claimants }: Claim): Trace => {
  const names = toNames(claimants);

  if (claimants.length > 1) {
    return { owner: null, because: `${names} have this id` };
  }

  return {
    owner: null,
    because: `${names} has the same id schema, and so have other things`,
  };
};

type Spot = {
  shape: Shape;
  field: string;
  /** Whether it can only be an id here. */
  isSure: boolean;
  /** What has it as its `id`, where it is not a field that holds it. */
  part: Shape | null;
};

const isMeant = (
  { field, isSure, part }: Spot,
  { names }: Claim,
  only: Entity,
) => {
  // Whoever exports `CustomerId` means it, whatever the field is called.
  if (names.size > 0) {
    return true;
  }

  // Whose it is was asked for the whole part. When that is nobody, this is an id of its own.
  if (part === null) {
    return isSure && field !== "id";
  }

  // Without a name, one uuid may be there for more than a customer. A line with a price is none, whatever its id is.
  return isInside(part, only) || isTakenFrom(part, only);
};

/**
 * Knows whose an id is. The same id schema in two places means the same owner, but only where the schema is there for that id alone. One text or one uuid for everything says nothing, so there the name of the field has to say it, and nobody guesses.
 */
export class Owners {
  #claims = new Map<unknown, Claim>();
  #traces = new Map<unknown, Map<string, Trace | null>>();
  /** What a package exports although it is only a part of a kind, by the key of its shape. */
  #parts = new Map<unknown, Entity>();

  /** `exported` is everything that `from` has, with the name that it has there. */
  constructor(exported: [string, Entity][]) {
    const entities = exported.map(([, entity]) => entity);

    for (const entity of entities.filter(({ shape }) => hasOneId(shape))) {
      this.#claim(entity);
    }

    // A cat or a dog is a kind of its own only where neither cats nor dogs are one.
    for (const entity of entities.filter(({ shape }) => !hasOneId(shape))) {
      this.#claim(entity);
    }

    this.#findParts();

    for (const [name, { shape }] of exported) {
      if (isIdShape(shape)) {
        this.#claims.get(shape.key)?.names.add(toPlainName(name));
      }
    }

    const seen = new Map<unknown, Set<string | null>>();

    for (const [, { shape }] of exported) {
      this.#markPlain(shape, null, seen);
    }
  }

  #claim(entity: Entity) {
    for (const id of listIds(entity.shape)) {
      if (isIdShape(id) && typeof id.key !== "symbol") {
        this.#claimId(entity, id);
      }
    }
  }

  #claimId(entity: Entity, id: Shape) {
    const claim = this.#claims.get(id.key);

    if (claim !== undefined && hasOneId(entity.shape)) {
      claim.claimants.push(entity);
    }

    if (claim !== undefined) {
      return;
    }

    const brand = id.is === "value" ? id.brand : null;

    const names = [brand, id.key].flatMap((name) => {
      if (typeof name !== "string") {
        return [];
      }

      return [toPlainName(name)];
    });

    this.#claims.set(id.key, {
      claimants: [entity],
      names: new Set(names),
      isPlainToo: false,
    });
  }

  /** Two that have the same id may be one kind and a part of it, and a part is no kind. */
  #findParts() {
    for (const claim of this.#claims.values()) {
      const { claimants } = claim;

      claim.claimants = claimants.filter((one) => {
        const whole = claimants.find((other) => isPartOfKind(one, other));

        if (whole !== undefined) {
          this.#parts.set(one.shape.key, whole);
        }

        return whole === undefined;
      });
    }
  }

  /** Whether something with an id is only a part of a kind, and none of its own. */
  isPart(shape: Shape) {
    if (this.#parts.has(shape.key)) {
      return true;
    }

    const isOwn = ({ shape: { key } }: Entity) => key === shape.key;

    // Either a customer or a team, wherever these are kinds.
    if (!hasOneId(shape)) {
      return listIds(shape).some((id) => {
        const claimants = this.#claims.get(id.key)?.claimants ?? [];

        return claimants.length > 0 && !claimants.some(isOwn);
      });
    }

    return listIds(shape).some((id) => {
      const owner = this.traceId(id, "", shape)?.owner ?? null;

      // Whatever has something of its own is a kind of its own, such as a document with its text.
      return owner !== null && !isOwn(owner) && isInside(shape, owner);
    });
  }

  /** Finds the id schemas that a title or a note has too. */
  #markPlain(
    shape: Shape,
    field: string | null,
    seen: Map<unknown, Set<string | null>>,
  ) {
    if (isIdShape(shape)) {
      const claim = this.#claims.get(shape.key);

      if (claim !== undefined && field !== null && !isIdName(field)) {
        claim.isPlainToo = true;
      }

      return;
    }

    // Only an object is the same in every field. A list and a union pass the name of the field on.
    const place = shape.is === "object" ? null : field;
    const places = seen.get(shape.key) ?? new Set();

    if (shape.is === "literal" || places.has(place)) {
      return;
    }

    seen.set(shape.key, places.add(place));

    if (shape.is === "object") {
      for (const { name, shape: inner } of shape.fields) {
        this.#markPlain(inner, name, seen);
      }
    }

    if (shape.is === "union") {
      for (const one of shape.of) {
        this.#markPlain(one, field, seen);
      }
    }

    if (shape.is === "list") {
      for (const one of [...(shape.each ?? []), shape.of]) {
        this.#markPlain(one, field, seen);
      }
    }
  }

  /** The one that the whole schema is there for, and `null` where the name of a field has to decide. */
  #findOnly({ claimants, names, isPlainToo }: Claim) {
    const [only, ...others] = claimants;

    if (only === undefined) {
      return null;
    }

    if (names.size === 0) {
      if (others.length > 0 || isPlainToo) {
        return null;
      }

      return only;
    }

    // Exported as `Uuid`, it is there for more than one of them.
    if (![...names].every(isIdName)) {
      return null;
    }

    const wanted = [...names].map((name) =>
      toWords(name).slice(0, -1).join(" "),
    );

    const [named, ...alsoNamed] = claimants.filter((one) =>
      wanted.includes(toWords(one.name).join(" ")),
    );

    if (named !== undefined) {
      if (alsoNamed.length > 0) {
        return null;
      }

      return named;
    }

    if (others.length > 0) {
      return null;
    }

    return only;
  }

  /** Whose id a value is, in a field with this name. `null` where it is no id at all. */
  trace(shape: Shape, field: string) {
    return this.#trace({ shape, field, part: null });
  }

  /** The same for the `id` of a part, which is an id whatever the part is called. */
  traceId(shape: Shape, field: string, part: Shape) {
    return this.#trace({ shape, field, part });
  }

  #trace({ shape, field, part }: Omit<Spot, "isSure">) {
    if (!isIdShape(shape)) {
      return null;
    }

    const { key } = part ?? shape;
    const traces = this.#traces.get(key) ?? new Map<string, Trace | null>();
    const known = traces.get(field);

    if (known !== undefined) {
      return known;
    }

    const isSure = part !== null || isIdName(field);
    const trace = this.#read({ shape, field, isSure, part });

    this.#traces.set(key, traces.set(field, trace));

    return trace;
  }

  #read(spot: Spot): Trace | null {
    const { shape, field, isSure, part } = spot;
    const claim = this.#claims.get(shape.key);
    const whole = part === null ? undefined : this.#parts.get(part.key);

    if (whole !== undefined) {
      return toOwn(whole);
    }

    if (claim === undefined) {
      // The `id` of a part is usually its own.
      const isElsewhere =
        isSure &&
        field !== "id" &&
        shape.is === "value" &&
        shape.type === "string";

      if (isElsewhere) {
        return { owner: null, because: `a plain ${shape.format ?? "text"}` };
      }

      return null;
    }

    const only = this.#findOnly(claim);

    if (only !== null && isMeant(spot, claim, only)) {
      return toOwn(only);
    }

    // A plain text in `customer` may be the name of one, and a uuid is no name.
    if (!isSure && !hasIdFormat(shape)) {
      return null;
    }

    const [owner] = claim.claimants
      .filter(({ name }) => isNamedAfter(field, name))
      .sort((a, b) => compareNames(field, a.name, b.name));

    if (owner !== undefined) {
      return { owner, because: `it is named after ${owner.name}` };
    }

    if (!isSure) {
      return null;
    }

    return toDoubt(claim);
  }

  /** Why nobody can say whose an id is that is not called like one. A text that kinds share is mostly no id at all, and a uuid always is. */
  getDoubt(shape: Shape) {
    if (!hasIdFormat(shape)) {
      return null;
    }

    const claim = this.#claims.get(shape.key);

    if (claim?.claimants.length === 1 && claim.names.size === 0) {
      return toDoubt(claim);
    }

    return this.#read({ shape, field: "", isSure: true, part: null });
  }

  isClaimed(shape: Shape) {
    return this.#claims.has(shape.key);
  }

  /** The one kind that has this id schema, where nobody exported it under a name. In a field such as `parent` it may be its id or any other text. */
  findUnnamed(shape: Shape) {
    const claim = this.#claims.get(shape.key);

    if (claim === undefined || claim.names.size > 0) {
      return null;
    }

    const [only, ...others] = claim.claimants;

    if (only === undefined || others.length > 0) {
      return null;
    }

    return only;
  }

  /** Kinds that share one id schema, so that only the name of a field can tell them apart. */
  getUnclear() {
    return [...this.#claims.values()].flatMap((claim) => {
      if (claim.claimants.length < 2 || this.#findOnly(claim) !== null) {
        return [];
      }

      return [claim.claimants.map(({ name }) => name)];
    });
  }
}
