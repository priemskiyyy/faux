import type { Task } from "src/types/internal/Task";
import type { Shape } from "src/types/Shape";

/** So often has a clue to be what met a rule, before chance is not asked first any more. */
const ENOUGH = 4;

/** What met a rule, and how often. */
type Known = { key: unknown; field: string; clues: number; isLucky: boolean };

/** What met the rules in the lists of one row. Where it never was chance, the next hundred parts of the same list do not have to wait for it. A clue starts from the same first try, so they are the same ones as before, only sooner. One more field has an experience of its own, so it changes nothing in the others. */
export class Experience {
  #known: Known[] = [];

  add({ key }: Shape, { place }: Task, wasClue: boolean) {
    const field = place.names.join(".");

    const known = this.#find(key, field) ?? {
      key,
      field,
      clues: 0,
      isLucky: false,
    };

    this.#known = [
      ...this.#known.filter((one) => one !== known),
      { ...known, clues: known.clues + 1, isLucky: known.isLucky || !wasClue },
    ];
  }

  needsClue({ key }: Shape, { place }: Task) {
    const known = this.#find(key, place.names.join("."));

    return known !== undefined && !known.isLucky && known.clues >= ENOUGH;
  }

  #find(key: unknown, field: string) {
    return this.#known.find((one) => one.key === key && one.field === field);
  }
}
