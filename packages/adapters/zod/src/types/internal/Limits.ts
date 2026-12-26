import type { Bound } from "src/types/internal/Bound";

export type Limits = {
  lows: Bound[];
  highs: Bound[];
  steps: (number | bigint)[];
  /** The length of a text or a list, or the size of a set or a file. */
  least: number;
  most: number | null;
  format: string | null;
  patterns: RegExp[];
  prefix: string;
  part: string;
  suffix: string;
  /** What a URL has to have. */
  protocol: RegExp | null;
  hostname: RegExp | null;
  /** Of a UUID. */
  version: number | null;
  mimes: string[];
  /** How a JWT has to be signed. */
  algorithm: string | null;
  /** Something like `trim()`, so what comes out may be another text. */
  isRewritten: boolean;
};
