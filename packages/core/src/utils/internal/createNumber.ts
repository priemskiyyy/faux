import { hash } from "src/utils/internal/hash";

/** So many numbers one hash can tell apart, and so many the rest of a whole number that is still exact. */
const HASHES = 2 ** 32;
const MORE = 2 ** 21;

export const createNumber = (seed: string) => {
  let turn = 0;

  return (from: number, to: number) => {
    const count = Math.max(1, Math.floor(to - from) + 1);
    const low = hash(`${seed}#${turn}`);

    // Two dates can be further apart than one hash can say.
    const high = count > HASHES ? hash(`${seed}#${turn}/high`) % MORE : 0;

    turn += 1;

    return from + ((high * HASHES + low) % count);
  };
};
