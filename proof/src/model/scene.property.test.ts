import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import fc from "fast-check";
import { play } from "src/model/play";
import { predict } from "src/model/predict";
import * as shop from "src/model/shop";
import { steps } from "src/model/steps.fixture";
import type { World } from "src/model/World";
import { expect, test } from "vitest";

const RUNS = parseInt(process.env["FAUX_SCENES"] ?? "300", 10);
const SEED = parseInt(process.env["FAUX_SEED"] ?? "1", 10);
const SECONDS = 60 + RUNS / 10;

test(
  "a scene has what a plain list says it has, whatever a test does",
  () => {
    const faux = new Faux({ read: zod(), from: shop });

    fc.assert(
      fc.property(steps, fc.nat(), (history, seed) => {
        const scene = faux.scene({ seed });

        let world: World = {
          customer: [],
          product: [],
          order: [],
          shared: { customer: null, product: null },
        };

        for (const step of history) {
          const next = predict(step, world);

          expect(play(step, scene, world)).toEqual(next.result);
          expect(scene.made(shop.Customer)).toEqual(next.world.customer);
          expect(scene.made(shop.Product)).toEqual(next.world.product);
          expect(scene.made(shop.Order)).toEqual(next.world.order);

          world = next.world;
        }
      }),
      { numRuns: RUNS, seed: SEED },
    );
  },
  SECONDS * 1000,
);
