import type { FauxOptions } from "src/types/FauxOptions";
import type { SceneOptions } from "src/types/SceneOptions";
import type { Schema } from "src/types/Schema";
import type { Values } from "src/types/Values";
import { createScene } from "src/utils/internal/createScene";
import { explain } from "src/utils/internal/explain";
import { Registry } from "src/utils/internal/Registry";
import { View } from "src/utils/internal/View";

/**
 * Makes fake data from the schemas you already have. One for a package is enough, in a file next to the tests, and each test takes a scene of its own.
 *
 * @example
 * ```ts
 * export const faux = new Faux({ read: zod(), from: schemas });
 *
 * const { make } = faux.scene();
 *
 * make(Order, { status: "PAID" });
 * ```
 */
export class Faux {
  #registry: Registry;
  #values: Values[];
  #seed: number;

  constructor(options: FauxOptions) {
    this.#registry = new Registry(options);
    this.#values = options.values ?? [];
    this.#seed = options.seed ?? 1;
  }

  /** A small world of its own, one for each test. */
  scene({ seed = this.#seed }: SceneOptions = {}) {
    return createScene({
      registry: this.#registry,
      values: this.#values,
      seed,
    });
  }

  /** Where each field of a schema leads, and how Faux knows. */
  explain(schema: Schema) {
    return explain(new View(this.#registry), schema);
  }

  /** The names of those that share one id schema, so that only the name of a field can say whose an id is. */
  get unclear() {
    return this.#registry.owners.getUnclear();
  }
}
