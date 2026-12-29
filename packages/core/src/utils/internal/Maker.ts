import type { Before } from "src/types/internal/Before";
import type { Draft } from "src/types/internal/Draft";
import type { Entity } from "src/types/internal/Entity";
import type { Entry } from "src/types/internal/Entry";
import type { First } from "src/types/internal/First";
import type { Frame } from "src/types/internal/Frame";
import type { Linked } from "src/types/internal/Linked";
import type { LinkOptions } from "src/types/internal/LinkOptions";
import type { Mode } from "src/types/internal/Mode";
import type { Need } from "src/types/internal/Need";
import type { Origin } from "src/types/internal/Origin";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Workplace } from "src/types/internal/Workplace";
import type { Values } from "src/types/Values";
import { FauxError } from "src/utils/FauxError";
import { Budget } from "src/utils/internal/Budget";
import { Clash } from "src/utils/internal/Clash";
import { createNumber } from "src/utils/internal/createNumber";
import { close } from "src/utils/internal/close";
import { DeadEnd } from "src/utils/internal/DeadEnd";
import { ENDLESS } from "src/utils/internal/ENDLESS";
import { Experience } from "src/utils/internal/Experience";
import { fillCircle } from "src/utils/internal/fillCircle";
import { Filler } from "src/utils/internal/Filler";
import { getField } from "src/utils/internal/getField";
import { hash } from "src/utils/internal/hash";
import { giveBack } from "src/utils/internal/giveBack";
import { isIdentity } from "src/utils/internal/isIdentity";
import { isMeeting } from "src/utils/internal/isMeeting";
import { Mistake } from "src/utils/internal/Mistake";
import { narrowNeeds } from "src/utils/internal/narrowNeeds";
import { isPartOf } from "src/utils/internal/isPartOf";
import { isPlain } from "src/utils/internal/isPlain";
import { isSame } from "src/utils/internal/isSame";
import { Judge } from "src/utils/internal/Judge";
import { Ledger } from "src/utils/internal/Ledger";
import { PATIENCE } from "src/utils/internal/PATIENCE";
import { restore } from "src/utils/internal/restore";
import type { View } from "src/utils/internal/View";

/** How often a fake is tried again when its schema refuses it. */
const TRIES = 25;
/** One brings another one, which brings another one. After this many, what is there already is good enough. */
const LONGEST_CHAIN = 6;

type Options = { view: View; values: Values[]; seed: number };

type Wanted = Pick<LinkOptions, "needs" | "wish" | "isRight">;

type BuildOptions = {
  given: unknown[];
  /** What some fields may not have, although the schema takes it. */
  refused: Map<string, unknown[]>;
  /** What is in `given`, and nobody said it by hand. */
  asked: Set<string>;
  isFirm: boolean;
  before: Before | null;
  mode: Mode;
  salt: string;
};

type RestoreOptions = {
  first: First | null;
  draft: Draft;
  frame: Frame;
};

/** Makes the fakes of one scene, and those that they need. */
export class Maker {
  ledger = new Ledger();
  #view: View;
  #values: Values[];
  #seed: number;
  #budget = new Budget();
  #origins = new WeakMap<object, Origin>();
  /** What is being made right now, the outermost one first. */
  #frames: Frame[] = [];
  #shared = new Map<Entity, unknown>();
  #isOpenCall = false;

  constructor({ view, values, seed }: Options) {
    this.#view = view;
    this.#values = values;
    this.#seed = seed;
  }

  make(entity: Entity, given: unknown[], mode: Mode): Entry {
    if (this.#frames.length > 0) {
      return this.#makeOne(entity, given, mode);
    }

    this.#budget.refill();

    try {
      return this.#makeOne(entity, given, mode);
    } catch (error) {
      if (mode === "usual" || !this.#budget.isOver()) {
        throw error;
      }

      // Fifty of each took all tries, and a usual one is better than none.
      return this.make(entity, given, "usual");
    }
  }

  #makeOne(entity: Entity, given: unknown[], mode: Mode) {
    return this.keepAll(() =>
      this.#build(entity, {
        given,
        refused: new Map(),
        asked: new Set(),
        isFirm: false,
        before: null,
        mode,
        salt: "",
      }),
    );
  }

  /** One call of the user, whatever it makes: either all of it stays, or nothing. */
  keepAll<Value>(run: () => Value) {
    const mark = this.ledger.mark();
    const isInside = this.#isOpenCall;

    this.#isOpenCall = true;

    try {
      return run();
    } catch (error) {
      this.ledger.undo(mark);

      throw error;
    } finally {
      this.#isOpenCall = isInside;

      if (!isInside) {
        this.ledger.settle();
      }
    }
  }

  /** What `make` would give, and nothing of it stays. */
  look(entity: Entity, given: unknown[]) {
    const mark = this.ledger.mark();

    const { value } = this.#build(entity, {
      given,
      refused: new Map(),
      asked: new Set(),
      isFirm: false,
      before: null,
      mode: "usual",
      salt: "",
    });

    this.ledger.undo(mark);

    return value;
  }

  /** From now on, whatever belongs to one of its kind belongs to this one. A part stands for the one that it is a part of. */
  share({ entity, value }: Entry) {
    const origin = isPlain(value) ? this.#origins.get(value) : undefined;

    if (origin === undefined || !isIdentity(origin.id)) {
      throw new FauxError({
        code: "REFUSED",
        message: `${entity.name} has no id, so nothing can belong to it.`,
      });
    }

    this.#shared.set(origin.entity, origin.id);
  }

  /** Either there is a new one in the ledger, or everything is as it was. */
  #build(entity: Entity, options: BuildOptions) {
    const { given, refused, asked, isFirm, before, mode, salt } = options;
    const start = this.ledger.mark();
    const spent = this.#budget.getSpent();
    const forget = this.#view.meet(entity);

    if (forget !== null) {
      this.ledger.onUndo(forget);
    }

    const index = this.ledger.count(entity);
    const seed = `${this.#seed}/${entity.name}/${index}/${salt}`;

    const frame: Frame = {
      entity,
      mode,
      isNeeded: this.#frames.length > 0,
      id: undefined,
      fields: new Map(),
      done: new Set(),
      needs: [],
      refused,
      asked,
      isFirm,
      told: new Map(),
      last: null,
      lost: [],
      shown: [],
      heard: new Map(),
      isTorn: false,
      answers: new Map(),
      experience: new Experience(),
    };

    const workplace = this.#createWorkplace(frame);
    let problem = "";
    let first: First | null = null;
    let last: unknown;
    let repeats = 0;
    let said = new Set<string>();
    // A function was shown this very try, so nothing of an earlier one may come back.
    const hasFunction = given.some((one) => typeof one === "function");

    // Where everything that the rule is about was said, no other try can be right.
    const isStuck = (turn: number, value: unknown) => {
      const isUsual = mode === "usual" || turn > TRIES / 2;
      const isAgain = turn > PATIENCE && isSame(last, value);

      repeats = isUsual && isAgain ? repeats + 1 : 0;
      last = value;

      return repeats >= PATIENCE;
    };

    const throwIfStuck = (turn: number, { code, message }: Mistake) => {
      if (turn === TRIES - 1 || isStuck(turn, message)) {
        throw new FauxError({ code, message });
      }
    };

    this.#frames.push(frame);

    try {
      for (let turn = 0; turn < TRIES; turn += 1) {
        const mark = this.ledger.mark();
        const attempt = { entity, index, mode, seed, turn };
        const fill = () => new Filler(workplace, attempt).run(given, before);

        forgetTry(frame);

        const draft = catchOwn(frame, () => fillCircle(workplace, fill));
        const needs = [...frame.needs];

        if (draft instanceof Mistake) {
          this.ledger.undo(mark);

          throwIfStuck(turn, draft);

          continue;
        }

        if (draft instanceof Clash) {
          const { fields, done } = frame;
          const value = Object.fromEntries(fields);

          problem = draft.message;
          first = first ?? { value, needs, done: new Set(done) };
          this.ledger.undo(mark);

          continue;
        }

        const wrong = entity.reader.problem(
          entity.schema,
          close(entity.shape, draft.value),
        );

        if (wrong === null) {
          const value = this.#restore(entity, {
            first: hasFunction ? null : first,
            draft,
            frame,
          });

          giveBack(workplace, spent);

          return this.#keep({ ...draft, value, entity, needs }, index);
        }

        problem = wrong;
        said = draft.said;
        first = first ??
          draft.first ?? { value: draft.value, needs, done: null };
        this.ledger.undo(mark);

        if (isStuck(turn, draft.value)) {
          break;
        }
      }

      throw new DeadEnd({
        code: "REFUSED",
        message: `This ${entity.name} is not one its schema takes: ${problem}${this.#toAdvice(entity, { said, value: first?.value })}`,
      });
    } catch (error) {
      this.ledger.undo(start);

      throw error;
    } finally {
      this.#frames.pop();
    }
  }

  /** Where everything that somebody said is right by itself, a rule over several fields may be the reason. */
  #toAdvice(
    { shape }: Entity,
    { said, value: whole }: Pick<Draft, "said" | "value">,
  ) {
    const judge = new Judge(this.#view, this.#origins);

    const isRight = (name: string) => {
      const value = getField(whole, name);

      return judge.isRightIn(shape, name, value);
    };

    if (![...said].every(isRight)) {
      return "";
    }

    const name = this.#view.getExport(shape);
    const about = name === null ? "about" : `about(${name}, { fields })`;

    return `. If that is a rule over several fields, say how one follows from the others with \`${about}\`.`;
  }

  #restore(entity: Entity, { first, draft, frame }: RestoreOptions) {
    const { value } = draft;
    const { reader, schema, shape } = entity;

    if (first === null) {
      return value;
    }

    return restore({
      view: this.#view,
      judge: new Judge(this.#view, this.#origins),
      shape,
      around: null,
      first: first.value,
      last: value,
      needs: [...first.needs, ...frame.needs],
      isFixed: (name) =>
        name === "id" ||
        first.done?.has(name) === false ||
        frame.asked.has(name) ||
        frame.told.has(name),
      isRight: (one) => reader.problem(schema, close(shape, one)) === null,
    });
  }

  #keep(entry: Entry, index: number) {
    const { entity, id, value, said } = entry;

    if (this.ledger.find(entity, id) !== null) {
      this.ledger.uncount(entity, index);
    }

    this.ledger.add(entry);

    const isObject = typeof value === "object" && value !== null;

    // A part knows its row already.
    if (isObject && !this.#view.isPart(entity.shape)) {
      this.#origins.set(value, { entity, id, said });
    }

    return entry;
  }

  #createWorkplace(frame: Frame): Workplace {
    return {
      view: this.#view,
      ledger: this.ledger,
      budget: this.#budget,
      origins: this.#origins,
      values: this.#values,
      frame,
      isOpen: (entity) => this.#isOpen(entity),
      isTaken: (entity, id) => this.#isTaken(entity, id),
      isShown: (entity, id) => this.#findShown(entity, id) !== null,
      findOpen: (entity, id) => this.#findFrame(entity, id) ?? null,
      isLost: (entity, id) => this.#isLost(entity, id),
      isFitting: (entity, id, options) => this.#isFitting(entity, id, options),
      getShared: (entity) => this.#shared.get(entity),
      link: (entity, options) => this.#link(entity, options),
    };
  }

  #isTaken(entity: Entity, id: unknown) {
    if (id === undefined) {
      return false;
    }

    // Not the id that one of these had the last time: nobody is in their own way.
    return (
      this.ledger.find(entity, id) !== null ||
      this.#frames.some((frame) => frame.entity === entity && frame.id === id)
    );
  }

  #isLost(entity: Entity, id: unknown) {
    return (
      this.ledger.find(entity, id) === null &&
      this.#frames.some(({ lost, shown }) =>
        holdsNeed([...lost, ...shown], { entity, id }),
      )
    );
  }

  /** Whoever a function was shown comes back as they were, unless they belong to the one that it changes. */
  #findEarlier(entity: Entity, id: unknown) {
    const shown = this.#findShown(entity, id);

    if (shown === null) {
      return null;
    }

    const isWhole = shown.needs.every(
      (need) =>
        this.ledger.find(need.entity, need.id) !== null ||
        this.#isLost(need.entity, need.id),
    );

    if (!isWhole) {
      return null;
    }

    return shown;
  }

  /** The last one with this id that a function was shown. */
  #findShown(entity: Entity, id: unknown) {
    const shown = this.#frames
      .flatMap((frame) => frame.shown)
      .filter((one) => one.entity === entity && one.id === id);

    return shown.at(-1) ?? null;
  }

  #isFitting(entity: Entity, id: unknown, options: Wanted) {
    const frame = this.#findFrame(entity, id);

    if (frame !== undefined) {
      return canMeet(frame, options);
    }

    const entry = this.ledger.find(entity, id);

    if (entry === null) {
      return true;
    }

    return (
      isMeeting(entry.value, options.needs) && options.isRight(entry.value)
    );
  }

  #isOpen(entity: Entity) {
    if (this.#shared.has(entity)) {
      return true;
    }

    return (
      this.#frames.length < LONGEST_CHAIN &&
      this.#frames.every((frame) => frame.entity !== entity)
    );
  }

  #findFrame(entity: Entity, id: unknown) {
    return this.#frames.find(
      (frame) =>
        frame.entity === entity && [frame.id, frame.last?.id].includes(id),
    );
  }

  #link(entity: Entity, options: LinkOptions) {
    const { id, said, wish, needs, isWanted, isFirm, salt } = options;

    if (id === undefined) {
      const known = isWanted ? null : this.#findAnyone(entity, options);

      if (known === null) {
        return this.#linkNew(entity, {
          ...this.#toGiven(entity, options),
          isFirm,
          before: null,
          salt,
        });
      }

      return known;
    }

    const frame = this.#findFrame(entity, id);

    if (frame !== undefined) {
      return this.#toLinked(frame);
    }

    const entry = this.ledger.find(entity, id);
    const before = entry ?? this.#findEarlier(entity, id);
    const isRight = before !== null && isMeeting(before.value, needs);

    const isDone =
      isRight &&
      options.isRight(before.value) &&
      isPartOf({ ...wish, ...said }, before.value);

    if (entry !== null && isDone) {
      return toWhole(entry);
    }

    const { given, ...rest } = this.#toGiven(
      entity,
      isRight ? { ...options, needs: [] } : options,
    );

    return this.#linkNew(entity, {
      ...rest,
      given: [...given, { id }],
      isFirm,
      before,
      salt,
    });
  }

  #toLinked(frame: Frame): Linked {
    const { id, fields, done, last, told } = frame;

    if (last !== null) {
      return toWhole(last);
    }

    return {
      id,
      value: Object.fromEntries(
        // What is not there is known, and nothing to compare a state with.
        [...told, ...fields].filter(([, one]) => one !== undefined),
      ),
      isNew: false,
      isKnown: (name) => told.has(name) || done.has(name),
      tell: (name, value) => {
        this.#tell(frame, name, value);
      },
    };
  }

  /** What somebody says of a fake that is not finished yet. When they are taken back, so is what they said. */
  #tell(frame: Frame, name: string, value: unknown) {
    const { told } = frame;
    const isNew = !told.has(name);
    const before = told.get(name);

    // Two parts of the same one say two things of it, and only one of them can be true.
    if (!isNew && !isSame(before, value)) {
      frame.isTorn = true;
    }

    told.set(name, value);

    this.ledger.onUndo(() => {
      told.set(name, before);

      if (isNew) {
        told.delete(name);
      }
    });
  }

  /** What a new one is made from: one of the states that it may be in, one of the values that each field may have there, and what was said. */
  #toGiven(entity: Entity, { needs, said, salt, ...rest }: LinkOptions) {
    const count = this.ledger.getCount(entity);
    const seed = `${this.#seed}/${entity.name}/${count}/${salt}/needs`;
    const number = createNumber(seed);
    const judge = new Judge(this.#view, this.#origins);

    // What somebody said by hand may be of another state than the one that is wished for.
    const wish = judge.canHold(entity.shape, { ...rest.wish, ...said }, "")
      ? rest.wish
      : {};

    const wanted: PlainObject = { ...wish, ...said };

    const toOptions = (one: PlainObject) => ({
      given: [one, wanted],
      asked: new Set(
        Object.keys({ ...one, ...wish }).filter(
          (name) => !Object.hasOwn(said, name),
        ),
      ),
    });

    const possible = needs.flatMap(({ values: fields, refused }) => {
      const isRight = [...fields].every(
        ([name, values]) =>
          !Object.hasOwn(wanted, name) || values.includes(wanted[name]),
      );

      const one: PlainObject = Object.fromEntries(
        [...fields].map(([name, values]) => [
          name,
          values[number(0, values.length - 1)],
        ]),
      );

      // Only a card has the last four digits, so whoever says them means one.
      if (!isRight || !judge.canHold(entity.shape, { ...one, ...wanted }, "")) {
        return [];
      }

      return [{ ...toOptions(one), refused }];
    });

    return (
      possible[number(0, possible.length - 1)] ?? {
        ...toOptions({}),
        refused: new Map<string, unknown[]>(),
      }
    );
  }

  /** Whoever a small part is a part of is small, too, and nobody else is. */
  #getMode(entity: Entity): Mode {
    const [first, ...others] = this.#frames;

    if (first === undefined || first.entity === entity || others.length > 0) {
      return "usual";
    }

    if (this.#view.findOwner(first.entity.shape, "") === entity) {
      return first.mode;
    }

    return "usual";
  }

  #linkNew(entity: Entity, options: Omit<BuildOptions, "mode">): Linked {
    const { given, salt } = options;

    if (this.#frames.length > ENDLESS) {
      throw new DeadEnd({
        code: "NO_VALUE",
        message: `Each ${entity.name} needs another one, without an end. One of them has to be able to do without, or to be like the one that it needs.`,
      });
    }

    try {
      const mode = this.#getMode(entity);
      const entry = this.#build(entity, { ...options, mode });

      return { ...toWhole(entry), isNew: options.before === null };
    } catch (error) {
      const isFull = error instanceof DeadEnd && error.code === "NO_ID_LEFT";

      const isRight = (one: unknown) =>
        given.every((part) => isPartOf(part, one));

      const some = isFull ? this.#findSome(entity, isRight, salt) : null;

      // There can be no other one, so one of those that are there has to do.
      if (some === null) {
        throw error;
      }

      return some;
    }
  }

  /** Where a new one is not possible: the one that is being made, or somebody who is there already. */
  #findAnyone(entity: Entity, options: LinkOptions) {
    const { needs, isRight, taken, salt } = options;

    const frame = this.#frames.find(
      (one) =>
        one.entity === entity &&
        !taken.includes(one.id) &&
        canMeet(one, options),
    );

    if (frame !== undefined) {
      return this.#toLinked(frame);
    }

    if (this.#frames.length < LONGEST_CHAIN) {
      return null;
    }

    return this.#findSome(
      entity,
      (value) =>
        !taken.includes(getField(value, "id")) &&
        isMeeting(value, needs) &&
        isRight(value),
      salt,
    );
  }

  #findSome(
    entity: Entity,
    isRight: (value: unknown) => boolean,
    salt: string,
  ) {
    const some = this.ledger
      .getAll(entity)
      .filter(({ value }) => isRight(value));

    const one =
      some[hash(`${this.#seed}/${entity.name}/${salt}`) % some.length];

    if (one === undefined) {
      return null;
    }

    return toWhole(one);
  }
}

const holdsNeed = (needs: Need[], { entity, id }: Need) =>
  needs.some((need) => need.entity === entity && need.id === id);

/** Each try starts with nothing that the one before it has found out. */
const forgetTry = (frame: Frame) => {
  frame.told.clear();
  frame.last = null;
  frame.lost = [];
  frame.shown = [];
  frame.heard.clear();
  frame.isTorn = false;
  frame.answers.clear();
};

/** Only what this one can change by becoming another one. Everything else is for whoever is around it. */
const catchOwn = (frame: Frame, run: () => Draft) => {
  try {
    return run();
  } catch (error) {
    const isOwn = error instanceof Clash || error instanceof Mistake;

    if (isOwn && error.frame === frame) {
      return error;
    }

    throw error;
  }
};

/** What is not there yet can still become what it has to be. */
const canMeet = (
  { fields, done, told, last }: Frame,
  { needs, wish, isRight }: Wanted,
) => {
  if (last !== null) {
    return isMeeting(last.value, needs) && isRight(last.value);
  }

  const known = Object.fromEntries([...told, ...fields]);

  const open = narrowNeeds(
    needs,
    (name) => told.has(name) || fields.has(name) || done.has(name),
  );

  const unknown = Object.entries(wish).filter(
    ([name]) => !done.has(name) && !told.has(name),
  );

  return (
    isMeeting(known, open) &&
    isRight({ ...known, ...Object.fromEntries(unknown) })
  );
};

const toWhole = ({ id, value }: Pick<Draft, "id" | "value">): Linked => ({
  id,
  value,
  isNew: false,
  isKnown: () => true,
  // Nothing new for somebody who is there.
  tell: () => undefined,
});
