import type { Row } from "src/types/Row";
import type { Schema } from "src/types/Schema";
import type { SweepOptions } from "src/types/SweepOptions";
import type { Faux } from "src/utils/Faux";
import { FauxError } from "src/utils/FauxError";
import { check } from "src/utils/internal/check";

const SEEDS = 20;
/** After so many rows, another seed says nothing new. It counts rows and no time, so that it is the same on every machine. */
const ENOUGH = 2000;
/** Runners give up after five seconds, and in some packages everything belongs to everything. */
const TIMEOUT = 60_000;

/** A row may also be an instance of a class. */
const isIdOf = (id: unknown, row: unknown) =>
  typeof row === "object" && row !== null && "id" in row && row.id === id;

const canRead = (faux: Faux, value: unknown): value is Schema => {
  try {
    // Only a schema can be explained, and nothing is made for it.
    Reflect.apply((schema: Schema) => faux.explain(schema), undefined, [value]);

    return true;
  } catch (error) {
    if (error instanceof FauxError && error.code === "UNKNOWN_SCHEMA") {
      return false;
    }

    throw error;
  }
};

/**
 * Makes every schema of a package twenty times, one test for each, also the smallest and the largest. One that brings thousands of rows has fewer seeds, and an id has one, because its owner has a test, too. It is the first test to write after `new Faux()`: it finds the schemas that need a word from you.
 *
 * @example
 * ```ts
 * import * as schemas from "@acme/schemas";
 * import { test } from "vitest";
 *
 * sweep({ test, faux, from: schemas });
 * ```
 */
export const sweep = ({ test, faux, from }: SweepOptions) => {
  const schemas = [from]
    .flat()
    .flatMap((one) => Object.entries(one))
    .filter((entry): entry is [string, Schema] => canRead(faux, entry[1]));

  if (schemas.length === 0) {
    throw new FauxError({
      code: "UNKNOWN_SCHEMA",
      message:
        "There is no schema to sweep. Pass the module itself: `import * as schemas`, and check that `read` has the reader for its library.",
    });
  }

  const swept = new Set<unknown>(schemas.map(([, schema]) => schema));

  /** Whether this is only the id of somebody who has a test of their own. */
  const isOfAnother = (fake: unknown, rows: Row[]) =>
    rows.some(({ schema, value }) => swept.has(schema) && isIdOf(fake, value));

  const sweepOne = (name: string, schema: Schema) => {
    let count = 0;

    for (let seed = 1; seed <= SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const fake = make(schema);

      make.smallest(schema);
      make.largest(schema);

      check(`${name} again`, faux.scene({ seed }).make(schema), fake);

      const rows = made.all();

      count += rows.length;

      if (count >= ENOUGH || isOfAnother(fake, rows)) {
        return;
      }
    }
  };

  for (const [name, schema] of schemas) {
    test(
      `${name} is always valid, and the same on every run`,
      () => sweepOne(name, schema),
      TIMEOUT,
    );
  }
};
