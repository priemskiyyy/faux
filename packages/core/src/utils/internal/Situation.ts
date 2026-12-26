import type { Attempt } from "src/types/internal/Attempt";
import type { Base } from "src/types/internal/Base";
import type { Mode } from "src/types/internal/Mode";
import type { Place } from "src/types/internal/Place";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Task } from "src/types/internal/Task";
import type { Shape } from "src/types/Shape";
import { FauxError } from "src/utils/FauxError";
import { atField } from "src/utils/internal/atField";
import { countAt } from "src/utils/internal/countAt";
import { createNumber } from "src/utils/internal/createNumber";
import { DeadEnd } from "src/utils/internal/DeadEnd";
import { getLastName } from "src/utils/internal/getLastName";
import { isWholeRight } from "src/utils/internal/isWholeRight";
import type { Judge } from "src/utils/internal/Judge";
import { listObjects } from "src/utils/internal/listObjects";
import { PATIENCE } from "src/utils/internal/PATIENCE";
import { toText } from "src/utils/internal/toText";
import { TRIES } from "src/utils/internal/TRIES";
import type { View } from "src/utils/internal/View";

/** How often a schema may be inside of itself. Below that everything is as small as it can be, so a tree ends, and does not become a forest. */
const LOOPS = { usual: 2, largest: 1, smallest: 0 } satisfies Record<
  Mode,
  number
>;

/** What holds at one place of a fake: how it is filled there, with which seed, and what it is called. */
export class Situation {
  #attempt: Attempt;
  #view: View;
  #judge: Judge;

  constructor(attempt: Attempt, view: View, judge: Judge) {
    this.#attempt = attempt;
    this.#view = view;
    this.#judge = judge;
  }

  getMode({ loops, turn }: Pick<Task, "loops" | "turn">) {
    if (loops > LOOPS[this.#attempt.mode]) {
      return "smallest";
    }

    // The smallest or the largest one broke the rule so often that a usual one is better than none.
    if (turn > TRIES / 2) {
      return "usual";
    }

    return this.#attempt.mode;
  }

  getSeed({ place, salt }: Pick<Task, "place" | "salt">) {
    return `${this.#attempt.seed}/${place.path}/${salt}`;
  }

  count({ place, turn }: Task) {
    return countAt({ index: this.#attempt.index, place, turn });
  }

  /** `order` or `order.lines.0.price`. */
  getName({ path }: Place) {
    const { name } = this.#attempt.entity;

    if (path === "") {
      return name;
    }

    return `${name}.${path}`;
  }

  /** What an earlier version had is only a wish. When a rule refuses it often enough, one field after the other gives way. */
  isGivingWay(task: Task) {
    const { base, turn } = task;

    if (base === null || base.isFirm || turn - base.turn < PATIENCE) {
      return false;
    }

    return createNumber(`${this.getSeed(task)}/keep`)(0, 1) === 0;
  }

  canKeep(shape: Shape, base: Base, task: Task) {
    return (
      !this.isGivingWay(task) &&
      this.#judge.canHold(shape, base.value, getLastName(task.place)) &&
      isWholeRight(shape, base.value)
    );
  }

  /** What a row has is of no use where a rule of the part refuses it. Then the part has one of its own, and somebody is looked for who has the same. */
  getBase(shape: Shape, { base, link }: Task) {
    // A part as a whole is always the one of its row.
    if (base === null || !base.isFirm || link !== null) {
      return base;
    }

    if (isWholeRight(shape, base.value)) {
      return base;
    }

    return null;
  }

  toDeadEnd(shape: Shape, place: Place) {
    const name = this.#view.getExport(shape);
    const about = name === null ? "about" : `about(${name}, { value })`;

    return new DeadEnd({
      code: "NO_VALUE",
      message: `Nobody knows a value for ${this.getName(place)}. Say what a good one is with \`${about}\`, or in \`values\`.`,
    });
  }

  /** What `about` says is written by hand, so a wrong value is a mistake and not passed over. */
  toMistake(value: unknown, place: Place) {
    return new FauxError({
      code: "REFUSED",
      message: `\`about\` says ${toText(value)} for ${this.getName(place)}, and its schema does not take that.`,
    });
  }

  /** Some schemas take a copy that only looks like a set, and whoever asks for its items gets an error. */
  toBroken(kind: unknown, value: unknown, place: Place) {
    return new FauxError({
      code: "REFUSED",
      message: `${this.getName(place)} is ${toText(value)}, and that is no ${toText(kind)}. Pass a real one. A copy by JSON or \`structuredClone\` is none any more.`,
    });
  }

  checkFields(shape: Shape, over: PlainObject, place: Place) {
    const unknown = this.#judge.findUnknown(shape, over, getLastName(place));

    if (unknown === null) {
      return;
    }

    const names = listObjects(shape).flatMap(({ fields }) =>
      fields.map(({ name }) => name),
    );

    throw new FauxError({
      code: "UNKNOWN_FIELD",
      message: `${this.#attempt.entity.name} has no field "${atField(place, unknown).path}". There is ${[...new Set(names)].join(", ")}.`,
    });
  }
}
