export type Limits = {
  low: number | bigint | Date | null;
  high: number | bigint | Date | null;
  /** The limit itself does not count. */
  isAbove: boolean;
  isBelow: boolean;
  steps: number[];
  /** Of a text or of a list. */
  least: number;
  most: number | null;
  format: string | null;
  /** Of a UUID. */
  version: number | null;
  /** What a text starts with, where a pattern says it in plain letters. */
  prefix: string;
  part: string;
  suffix: string;
  /** Those that somebody wrote, and not what Effect makes of its other rules. */
  patterns: RegExp[];
};
