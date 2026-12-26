import type { Row } from "src/types/Row";

type LooseMake = (schema: unknown, ...given: unknown[]) => unknown;

/** A scene as it is inside, where nobody knows the type of a schema. */
export type LooseScene = {
  make: LooseMake & {
    many: (schema: unknown, count: number, ...given: unknown[]) => unknown[];
    every: (
      schema: unknown,
      field: string,
      ...given: unknown[]
    ) => Record<string, unknown>;
    smallest: LooseMake;
    largest: LooseMake;
    broken: LooseMake;
  };
  share: LooseMake;
  made: ((schema: unknown) => unknown[]) & { all: () => Row[] };
};
