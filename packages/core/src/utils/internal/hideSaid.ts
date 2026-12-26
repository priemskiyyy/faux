import type { Answer } from "src/types/internal/Answer";
import type { PlainObject } from "src/types/internal/PlainObject";
import { getField } from "src/utils/internal/getField";

/** Everything as it came out, and what the function says itself as if it had said nothing. */
export const hideSaid = (
  value: PlainObject,
  { shown, said }: Answer,
): PlainObject =>
  Object.fromEntries(
    Object.entries(value).map(([name, one]) => {
      const isSaid = getField(said, name) !== undefined;

      return [name, isSaid ? getField(shown, name) : one];
    }),
  );
