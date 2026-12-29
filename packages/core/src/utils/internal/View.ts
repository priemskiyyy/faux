import type { Entity } from "src/types/internal/Entity";
import type { Trace } from "src/types/internal/Trace";
import type { Shape } from "src/types/Shape";
import { findId } from "src/utils/internal/findId";
import { isIdShape } from "src/utils/internal/isIdShape";
import { listInside } from "src/utils/internal/listInside";
import type { Registry } from "src/utils/internal/Registry";

const toTrace = (row: Entity): Trace => ({
  owner: row,
  because: `it is the schema of ${row.name}`,
});

/** What one scene knows of the schemas: all that the Faux was told, and those that only this scene has met. They stay here, so that no scene ever changes what another one makes. */
export class View {
  #registry: Registry;
  #met = new Map<unknown, Entity>();

  constructor(registry: Registry) {
    this.#registry = registry;
  }

  getEntity(schema: unknown) {
    const entity = this.#registry.getEntity(schema);
    const { shape } = entity;

    return this.#registry.findRow(shape) ?? this.#met.get(shape.key) ?? entity;
  }

  /** Whom somebody means who names a schema. A part stands for the one that it is a part of. */
  getKind(schema: unknown) {
    const entity = this.getEntity(schema);

    return this.findOwner(entity.shape, "") ?? entity;
  }

  /** From now on this is a kind here, although no package has it. Gives a way back, and `null` for one that is known. */
  meet(entity: Entity) {
    const { shape } = entity;

    const isKnown =
      this.#registry.findRow(shape) !== null || this.#met.has(shape.key);

    if (isKnown || findId(shape) === null || this.isPart(shape)) {
      return null;
    }

    this.#met.set(shape.key, entity);

    return () => {
      this.#met.delete(shape.key);
    };
  }

  isPart(shape: Shape) {
    return this.#registry.owners.isPart(shape);
  }

  getExport(shape: Shape) {
    return this.#registry.getExport(shape);
  }

  getKnown(shape: Shape) {
    return this.#registry.getKnown(shape);
  }

  trace(shape: Shape, field: string): Trace | null {
    const row = this.#registry.findRow(shape);

    if (row !== null) {
      return toTrace(row);
    }

    if (shape.is === "link") {
      return {
        owner: this.getKind(shape.to()),
        because: "the schema itself says so",
      };
    }

    const ofStates =
      shape.is === "union" ? this.#traceAll(shape.of, field) : null;

    if (ofStates !== null) {
      return ofStates;
    }

    const id = shape.is === "object" ? findId(shape) : null;

    const trace =
      id === null
        ? this.#registry.owners.trace(shape, field)
        : this.#registry.owners.traceId(id, field, shape);

    const met = this.#met.get(shape.key);

    if (met !== undefined && !trace?.owner) {
      return toTrace(met);
    }

    if (id === null) {
      return trace;
    }

    // What nobody knows is said of the id in it.
    if (!trace?.owner) {
      return null;
    }

    return {
      ...trace,
      because: trace.because.replace(/^it is the id/, "its id is the id"),
    };
  }

  /** What an open and a closed order have in common, where a field holds a part of either of them: the order. So it is looked for first, and then it says which one it is. */
  #traceAll(states: Shape[], field: string) {
    const isOfParts = states.every(
      (one) => one.is === "object" && findId(one) !== null,
    );

    if (!isOfParts) {
      return null;
    }

    const [first = null, ...others] = states.map((one) =>
      this.trace(one, field),
    );

    if (!first?.owner || others.some((one) => one?.owner !== first.owner)) {
      return null;
    }

    return first;
  }

  getDoubt(shape: Shape) {
    return this.#registry.owners.getDoubt(shape);
  }

  findOwner(shape: Shape, field: string) {
    return this.trace(shape, field)?.owner ?? null;
  }

  /** Also where it may be nobody. */
  isIdOfOther(shape: Shape, field: string): boolean {
    if (isIdShape(shape)) {
      return this.findOwner(shape, field) !== null;
    }

    return listInside(shape).some((one) => this.isIdOfOther(one, field));
  }

  getNeeds(owner: Entity, shape: Shape) {
    return this.#registry.getNeeds(owner, shape);
  }

  /** Whether this is the id of somebody, and nobody can say of whom. Enough to rather leave a field empty. */
  isUnclear(shape: Shape, field: string) {
    const { owners } = this.#registry;
    const trace = this.trace(shape, field) ?? owners.getDoubt(shape);

    return trace?.owner === null && owners.isClaimed(shape);
  }

  /** Whose id this may be, where it may be any other text, too. */
  findUnnamed(shape: Shape) {
    return this.#registry.owners.findUnnamed(shape);
  }
}
