import type { Candidates } from "src/types/internal/Candidates";
import type { Limits } from "src/types/internal/Limits";

const RANGE = 100n;
const HUGE = 999_999_999n;

const toBigint = (value: Limits["low"], more: bigint) => {
  if (typeof value === "bigint") {
    return value + more;
  }

  return null;
};

const getFirst = (high: bigint | null) => {
  if (high !== null && high < 0n) {
    return high - RANGE;
  }

  return 0n;
};

export const createBigints = (limits: Limits): Candidates => {
  const low = toBigint(limits.low, limits.isAbove ? 1n : 0n);
  const high = toBigint(limits.high, limits.isBelow ? -1n : 0n);
  const first = low ?? getFirst(high);
  const count = high === null ? RANGE : high - first + 1n;

  return {
    readable: ({ index }) => [
      BigInt(index),
      first + (count < 1n ? 0n : BigInt(index) % count),
    ],
    smallest: () => [first],
    largest: () => [high ?? first + HUGE],
  };
};
