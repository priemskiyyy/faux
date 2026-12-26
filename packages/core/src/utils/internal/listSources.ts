import type { Clue } from "src/types/internal/Clue";
import type { Source } from "src/types/internal/Source";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { isList } from "src/utils/internal/isList";
import { listLeaves } from "src/utils/internal/listLeaves";
import { listSums } from "src/utils/internal/listSums";

const listValues = (clue: Clue, values: unknown[]): unknown[] => {
  if (clue.is === "neighbor") {
    return values.flatMap((one) => listLeaves(one));
  }

  if (clue.is === "sum") {
    return values.flatMap(listSums);
  }

  if (clue.is === "member") {
    return values
      .filter((one) => isList(one))
      .flatMap((items) => items.flatMap((item) => listLeaves(item)));
  }

  return assertUnreachable(clue);
};

/** What clues can be about in the fields that are there already. */
export const listSources = (
  clues: Clue[],
  fields: Map<string, unknown>,
): Source[] =>
  clues.flatMap((clue) =>
    listValues(clue, [...fields.values()]).map((value) => ({ clue, value })),
  );
