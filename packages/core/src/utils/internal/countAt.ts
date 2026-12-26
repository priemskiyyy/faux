import type { Place } from "src/types/internal/Place";
import { hash } from "src/utils/internal/hash";

/** So that two places in one fake, and two tries, never count alike. */
const SPOTS = 1000;
const TURNS = 100_000;
const LIMIT = 10_000_000;

type Options = {
  index: number;
  place: Place;
  turn: number;
  /** How far away from the others this one is, where a rule may ask for two that differ. */
  apart?: number;
};

/** The number that a value is written with, `product 1001`: another one for every fake, place in a list and try. */
export const countAt = ({ index, place, turn, apart = 0 }: Options) => {
  const spot = place.spots.reduce((sum, one) => {
    if (sum > LIMIT) {
      return LIMIT + (hash(`${sum}.${one}`) % 1_000_000_000);
    }

    return sum * 50 + one + 1;
  }, 0);

  return index + spot * SPOTS + turn * TURNS + apart;
};
