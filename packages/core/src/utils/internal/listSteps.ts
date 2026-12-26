import type { ValueShape } from "src/types/internal/ValueShape";
import { listNeighbors } from "src/utils/internal/listNeighbors";

/** What comes after a value or before it, as this schema takes it. One for each distance, the closest first. */
export const listSteps = (
  shape: ValueShape,
  value: unknown,
  side: 1 | -1,
): unknown[] => {
  const own = shape.near?.(value, side) ?? [];
  const steps = [...listNeighbors(value, side), ...own.map((one) => [one])];

  return steps.flatMap((ways) =>
    ways.filter((way) => way !== value && shape.fits(way)).slice(0, 1),
  );
};
