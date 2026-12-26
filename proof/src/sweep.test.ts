import { Faux } from "@priemskiyyy/faux";
import { sweep } from "@priemskiyyy/faux/testing";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import { expect, test } from "vitest";
import { z } from "zod/v4";

const CustomerId = z.string().brand("CustomerId");

/** Runs every test of a sweep, and says how many rows each of them made and how long it may take. */
const runAll = (from: Record<string, unknown>) => {
  const faux = new Faux({ read: [zod(), effect()], from });
  const results: { name: string; scenes: number; timeout: unknown }[] = [];
  const createScene = faux.scene.bind(faux);
  let scenes = 0;

  faux.scene = (options) => {
    scenes += 1;

    return createScene(options);
  };

  sweep({
    test: (name, run, timeout) => {
      scenes = 0;
      run();
      results.push({ name: name.split(" ")[0] ?? "", scenes, timeout });
    },
    faux,
    from,
  });

  return results;
};

test("an id is asked for once, because its owner has a test of its own", () => {
  const Customer = z.object({ id: CustomerId, name: z.string() });
  const [id, customer] = runAll({ CustomerId, Customer });

  expect(customer).toMatchObject({ name: "Customer", scenes: 40 });
  expect(id).toMatchObject({ name: "CustomerId", scenes: 2 });
});

test("also where its owner is a class", () => {
  const ShelfId = Schema.String.pipe(Schema.brand("ShelfId"));

  class Shelf extends Schema.Class<Shelf>("Shelf")({
    id: ShelfId,
    title: Schema.String,
  }) {}

  const [id, shelf] = runAll({ ShelfId, Shelf });

  expect(shelf).toMatchObject({ name: "Shelf", scenes: 40 });
  expect(id).toMatchObject({ name: "ShelfId", scenes: 2 });
});

test("an id that nobody else is asked for has every seed", () => {
  const Customer = z.object({ id: CustomerId, name: z.string() });
  const faux = new Faux({ read: zod(), from: { CustomerId, Customer } });
  let scenes = 0;
  const createScene = faux.scene.bind(faux);

  faux.scene = (options) => {
    scenes += 1;

    return createScene(options);
  };

  sweep({ test: (_, run) => run(), faux, from: { CustomerId } });

  expect(scenes).toBe(40);
});

test("a schema that brings thousands of rows has fewer seeds, the same number on every machine", () => {
  const Customer = z.object({ id: CustomerId, name: z.string() });

  const City = z.object({
    id: z.string(),
    streets: z.array(z.array(CustomerId).min(10)).min(100),
  });

  const [, , city] = runAll({ CustomerId, Customer, City });

  expect(city).toMatchObject({ name: "City", scenes: 2 });
});

test("a test may take longer than runners allow", () => {
  const Customer = z.object({ id: CustomerId });
  const [first] = runAll({ Customer });

  expect(first?.timeout).toBe(60_000);
});
