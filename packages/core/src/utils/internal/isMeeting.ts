import type { Needs } from "src/types/internal/Needs";
import { getField } from "src/utils/internal/getField";

export const isMeeting = (row: unknown, needs: Needs) => {
  if (needs.length === 0) {
    return true;
  }

  return needs.some(
    ({ values, refused }) =>
      [...values].every(([name, some]) => some.includes(getField(row, name))) &&
      [...refused].every(([name, some]) => !some.includes(getField(row, name))),
  );
};
