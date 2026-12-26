import { isSame } from "src/utils/internal/isSame";
import { toText } from "src/utils/internal/toText";

/** Fails a test in any test runner: they all take an error. */
export const check = (what: string, got: unknown, wanted: unknown) => {
  if (!isSame(got, wanted)) {
    throw new Error(`${what}: ${toText(got)} instead of ${toText(wanted)}`);
  }
};
