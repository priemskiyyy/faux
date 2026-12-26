import { Arbitrary, Effect, Exit, Schema } from "effect";
import type { Limits } from "src/types/internal/Limits";
import { dropLooks } from "src/utils/internal/dropLooks";

/** Nearly always the first text is right, and each of them takes a while. Only a pattern that looks ahead is not met at the first try. */
const COUNTS = [1, 200];

const listSome = (
  schema: Schema.Codec<string>,
  options: { count: number; seed: string },
) => {
  const samples = Effect.suspend(() =>
    Arbitrary.sampleEffect(Arbitrary.schema(schema), options),
  );

  const exit = Effect.runSyncExit(samples);

  if (Exit.isSuccess(exit)) {
    return exit.value;
  }

  return [];
};

/** Texts that nearly follow a pattern. Effect writes them, but it knows no flags and nothing that looks ahead, so it gets the pattern without them, and the schema has the last word. */
export const listTexts = function* (
  pattern: RegExp,
  { least, most }: Limits,
  seed: string,
) {
  const schema = Schema.String.check(
    Schema.isPattern(new RegExp(dropLooks(pattern.source))),
    Schema.isBetweenLength(least, most ?? least + 100),
  );

  for (const count of COUNTS) {
    yield* listSome(schema, { count, seed });
  }
};
