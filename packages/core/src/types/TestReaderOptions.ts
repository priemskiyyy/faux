import type { Reader } from "src/types/Reader";
import type { Samples } from "src/types/Samples";
import type { Test } from "src/types/Test";

export type TestReaderOptions = {
  test: Test;
  read: Reader;
  /** The same few schemas, written in your library. */
  samples: Samples;
};
