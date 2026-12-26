/** How often a step of `one` is tried before it counts as one that never meets the other. */
const TRIES = 1000;

const isStep = (value: number, step: number) => {
  const times = value / step;

  return Math.abs(times - Math.round(times)) < 1e-9;
};

/** `multipleOf(4).multipleOf(6)` goes in steps of 12. */
export const toCommonStep = (one: number, other: number) => {
  const large = Math.max(one, other);
  const small = Math.min(one, other);

  for (let turn = 1; turn <= TRIES; turn += 1) {
    if (isStep(large * turn, small)) {
      return large * turn;
    }
  }

  return large;
};
