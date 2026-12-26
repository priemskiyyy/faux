import type { FauxErrorCode } from "src/types/FauxErrorCode";

export type FauxErrorOptions = {
  code: FauxErrorCode;
  message: string;
  cause?: unknown;
};
