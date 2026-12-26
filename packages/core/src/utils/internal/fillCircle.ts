import type { Draft } from "src/types/internal/Draft";
import type { Workplace } from "src/types/internal/Workplace";
import { getField } from "src/utils/internal/getField";
import { isSame } from "src/utils/internal/isSame";

/** Two that need each other cannot both be finished first. When the other one says something of this one that is not true in the end, both are made again, and this time it is known. */
export const fillCircle = (
  { frame, ledger, budget }: Pick<Workplace, "frame" | "ledger" | "budget">,
  fill: () => Draft,
) => {
  const mark = ledger.mark();
  const draft = fill();

  const isTrue = [...frame.told].every(([name, value]) =>
    isSame(value, getField(draft.value, name)),
  );

  const isDone = isTrue && !frame.isTorn;

  if (isDone || !budget.spend()) {
    return draft;
  }

  frame.lost = [...frame.lost, ...frame.needs];
  ledger.undo(mark);
  frame.last = draft;
  frame.told.clear();

  return fill();
};
