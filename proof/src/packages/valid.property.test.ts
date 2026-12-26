import { Faux } from "@priemskiyyy/faux";
import { forEveryPackage } from "src/packages/forEveryPackage.fixture";
import { isRecord } from "src/packages/isRecord";
import { expect } from "vitest";

forEveryPackage("everything is valid", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const faux = new Faux(options);

  for (const { schema, name, isRight } of kinds) {
    const { make } = faux.scene({ seed });

    for (const one of [
      make(schema),
      make.smallest(schema),
      make.largest(schema),
    ]) {
      expect(isRight(one), `${name} ${JSON.stringify(one)}`).toBe(true);
    }
  }
});

forEveryPackage(
  "everybody who was needed on the way is valid",
  ({ build, seed }) => {
    const { kinds, ...options } = build();
    const { make, made } = new Faux(options).scene({ seed });

    for (const { schema } of kinds) {
      make(schema);
      make.largest(schema);
    }

    for (const { name, value } of made.all()) {
      const kind = kinds.find((one) => one.name === name);

      expect(kind?.isRight(value), `${name} ${JSON.stringify(value)}`).toBe(
        true,
      );
    }
  },
);

const hasNothing = (value: unknown): boolean =>
  isRecord(value) &&
  Object.values(value).some((one) => one === undefined || hasNothing(one));

forEveryPackage(
  "something optional is there or not, and never undefined",
  ({ build, seed }) => {
    const { kinds, ...options } = build();
    const { make } = new Faux(options).scene({ seed });

    for (const { schema } of kinds) {
      expect(hasNothing(make(schema))).toBe(false);
      expect(hasNothing(make.smallest(schema))).toBe(false);
      expect(hasNothing(make.largest(schema))).toBe(false);
    }
  },
);

forEveryPackage("what is broken is really broken", ({ build, seed }) => {
  const { kinds, ...options } = build();
  const { make, made } = new Faux(options).scene({ seed });

  for (const { schema, name, isRight } of kinds) {
    for (const [field, value] of Object.entries(make.broken(schema))) {
      expect(isRight(value), `${name}.${field} ${JSON.stringify(value)}`).toBe(
        false,
      );
    }
  }

  expect(made.all()).toEqual([]);
});
