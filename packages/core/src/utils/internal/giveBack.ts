import type { Spent } from "src/types/internal/Spent";
import type { Workplace } from "src/types/internal/Workplace";

/** What was tried in vain on the way to something that stays costs nothing, so there is as much for the last of many as for the first. It counts again as soon as that is taken back. */
export const giveBack = (
  { ledger, budget }: Pick<Workplace, "ledger" | "budget">,
  before: Spent,
) => {
  const now = budget.getSpent();
  const tries = now.tries - before.tries;
  const clues = now.clues - before.clues;

  budget.charge({ tries: -tries, clues: -clues });
  ledger.onUndo(() => {
    budget.charge({ tries, clues });
  });
};
