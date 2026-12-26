import type { Reader } from "src/types/Reader";
import type { Shape } from "src/types/Shape";

export type Entity = {
  name: string;
  schema: unknown;
  reader: Reader;
  shape: Shape;
};
