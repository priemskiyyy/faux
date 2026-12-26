import type { Spent } from "src/types/internal/Spent";

/** Tries inside of tries grow without end, so there is one limit for all that one call tries in vain. */
const LIMIT = 2000;
/** And another one for clues, so that they never take a try from chance. */
const CLUES = 1000;

export class Budget {
  #tries = 0;
  #clues = 0;

  /** Whether one more try is allowed. One that makes others with it costs more. */
  spend(cost = 1) {
    this.#tries += cost;

    return !this.isOver();
  }

  isOver() {
    return this.#tries >= LIMIT;
  }

  canFollow() {
    return this.#clues < CLUES;
  }

  getSpent(): Spent {
    return { tries: this.#tries, clues: this.#clues };
  }

  /** What was spent since then on a clue in vain, all tries in it included. */
  moveToClues({ tries }: Spent) {
    this.#clues += this.#tries - tries;
    this.#tries = tries;
  }

  charge({ tries, clues }: Spent) {
    this.#tries += tries;
    this.#clues += clues;
  }

  refill() {
    this.#tries = 0;
    this.#clues = 0;
  }
}
