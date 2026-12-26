import type { About } from "src/types/About";
import type { FauxOptions } from "src/types/FauxOptions";
import type { Entity } from "src/types/internal/Entity";
import type { Known } from "src/types/internal/Known";
import type { Needs } from "src/types/internal/Needs";
import type { Reader } from "src/types/Reader";
import type { Shape } from "src/types/Shape";
import { FauxError } from "src/utils/FauxError";
import { findId } from "src/utils/internal/findId";
import { listNeeds } from "src/utils/internal/listNeeds";
import { Owners } from "src/utils/internal/Owners";
import { toPlainName } from "src/utils/internal/toPlainName";

/** Everything that was said to a Faux. Nothing that a scene does changes it, so every scene starts with the same. */
export class Registry {
  owners: Owners;
  #readers: Reader[];
  #names = new Map<unknown, string>();
  #entities = new Map<unknown, Entity>();
  /** By the key of their shape, so that a schema is found again where it stands inside another one. */
  #rows = new Map<unknown, Entity>();
  #known = new Map<unknown, Known>();
  #exports = new Map<unknown, string>();
  /** By the owner and the key of the part. It follows from the schemas alone, so it is worked out once for all scenes. */
  #needs = new WeakMap<Entity, Map<unknown, Needs>>();

  constructor({ read, from = [], about = [] }: FauxOptions) {
    this.#readers = [read].flat();

    const exported = [from]
      .flat()
      .flatMap((one): [string, unknown][] => Object.entries(one))
      .filter(([, value]) => this.#findReader(value) !== undefined);

    for (const [name, schema] of exported) {
      if (!this.#names.has(schema)) {
        this.#names.set(schema, toPlainName(name));
      }
    }

    for (const { schema, name } of about) {
      if (name !== undefined) {
        this.#names.set(schema, name);
      }
    }

    const entities = exported.map(([name, schema]): [string, Entity] => [
      name,
      this.#register(schema),
    ]);

    for (const [name, { shape }] of [...entities].reverse()) {
      this.#exports.set(shape.key, name);
    }

    const met = new Set<Entity>();

    this.owners = new Owners(
      // Two names for one schema are one kind. For an id they are two names that it has.
      entities.filter(([, entity]) => {
        const isNew = !met.has(entity);

        met.add(entity);

        return isNew || findId(entity.shape) === null;
      }),
    );

    for (const [, { shape }] of entities) {
      if (this.owners.isPart(shape)) {
        this.#rows.delete(shape.key);
      }
    }

    for (const one of about) {
      this.#learn(one);
    }
  }

  #findReader(schema: unknown) {
    return this.#readers.find((reader) => reader.reads(schema));
  }

  #register(schema: unknown) {
    const entity = this.getEntity(schema);

    if (findId(entity.shape) !== null) {
      this.#rows.set(entity.shape.key, entity);
    }

    return entity;
  }

  /** Several `about` for one schema add up, and the later one wins. */
  #learn({ schema, links = {}, fields = {}, value }: About) {
    const { shape } = this.getEntity(schema);
    const before = this.#known.get(shape.key);

    this.#known.set(shape.key, {
      links: new Map([...(before?.links ?? []), ...Object.entries(links)]),
      fields: new Map([...(before?.fields ?? []), ...Object.entries(fields)]),
      value: value ?? before?.value ?? null,
    });
  }

  getEntity(schema: unknown) {
    const met = this.#entities.get(schema);

    if (met !== undefined) {
      return met;
    }

    const reader = this.#findReader(schema);

    if (reader === undefined) {
      throw new FauxError({
        code: "UNKNOWN_SCHEMA",
        message:
          "No reader knows this schema. Give one that does in `read`: `zod()` reads Zod 4, also from `zod/mini`, and `effect()` reads Effect 4.",
      });
    }

    const shape = reader.shape(schema);

    const entity = this.#rows.get(shape.key) ?? {
      name:
        this.#names.get(schema) ?? toPlainName(reader.name(schema) ?? "one"),
      schema,
      reader,
      shape,
    };

    this.#entities.set(schema, entity);

    return entity;
  }

  findRow(shape: Shape) {
    return this.#rows.get(shape.key) ?? null;
  }

  /** What a schema is called where it is exported, the first name if there are several. */
  getExport(shape: Shape) {
    return this.#exports.get(shape.key) ?? null;
  }

  getKnown(shape: Shape) {
    return this.#known.get(shape.key) ?? null;
  }

  /** What a row has to be like, so that this can be a part of it. */
  getNeeds(owner: Entity, shape: Shape) {
    const all = this.#needs.get(owner) ?? new Map<unknown, Needs>();
    const needs = all.get(shape.key) ?? listNeeds(owner.shape, shape);

    this.#needs.set(owner, all.set(shape.key, needs));

    return needs;
  }
}
