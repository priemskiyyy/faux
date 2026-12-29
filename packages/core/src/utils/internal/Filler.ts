import type { Attempt } from "src/types/internal/Attempt";
import type { Base } from "src/types/internal/Base";
import type { Before } from "src/types/internal/Before";
import type { Draft } from "src/types/internal/Draft";
import type { Entity } from "src/types/internal/Entity";
import type { First } from "src/types/internal/First";
import type { ListShape } from "src/types/internal/ListShape";
import type { ObjectShape } from "src/types/internal/ObjectShape";
import type { Origin } from "src/types/internal/Origin";
import type { Place } from "src/types/internal/Place";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Task } from "src/types/internal/Task";
import type { UnionShape } from "src/types/internal/UnionShape";
import type { ValueShape } from "src/types/internal/ValueShape";
import type { Workplace } from "src/types/internal/Workplace";
import type { Shape } from "src/types/Shape";
import { FauxError } from "src/utils/FauxError";
import { assertUnreachable } from "src/utils/internal/assertUnreachable";
import { atField } from "src/utils/internal/atField";
import { atSpot } from "src/utils/internal/atSpot";
import { canBeNobody } from "src/utils/internal/canBeNobody";
import { catchDeadEnd } from "src/utils/internal/catchDeadEnd";
import { Clash } from "src/utils/internal/Clash";
import { close } from "src/utils/internal/close";
import { countItems } from "src/utils/internal/countItems";
import { countTries } from "src/utils/internal/countTries";
import { createId } from "src/utils/internal/createId";
import { fillCircle } from "src/utils/internal/fillCircle";
import { createNumber } from "src/utils/internal/createNumber";
import { createTools } from "src/utils/internal/createTools";
import { DeadEnd } from "src/utils/internal/DeadEnd";
import { ENDLESS } from "src/utils/internal/ENDLESS";
import { dropClue } from "src/utils/internal/dropClue";
import { fillValue } from "src/utils/internal/fillValue";
import { findFields } from "src/utils/internal/findFields";
import { followClue } from "src/utils/internal/followClue";
import { getField } from "src/utils/internal/getField";
import { getGrowth } from "src/utils/internal/getGrowth";
import { getLastName } from "src/utils/internal/getLastName";
import { giveBack } from "src/utils/internal/giveBack";
import { hasRule } from "src/utils/internal/hasRule";
import { hideSaid } from "src/utils/internal/hideSaid";
import { isIdShape } from "src/utils/internal/isIdShape";
import { isLeftOut } from "src/utils/internal/isLeftOut";
import { isList } from "src/utils/internal/isList";
import { isMet } from "src/utils/internal/isMet";
import { isById } from "src/utils/internal/isById";
import { isOneThing } from "src/utils/internal/isOneThing";
import { isNobody } from "src/utils/internal/isNobody";
import { isPartOf } from "src/utils/internal/isPartOf";
import { hasParts } from "src/utils/internal/hasParts";
import { isPlain } from "src/utils/internal/isPlain";
import { isPossible } from "src/utils/internal/isPossible";
import { isSame } from "src/utils/internal/isSame";
import { isWholeRight } from "src/utils/internal/isWholeRight";
import { isWrittenAlike } from "src/utils/internal/isWrittenAlike";
import { joinKnown } from "src/utils/internal/joinKnown";
import { joinSaid } from "src/utils/internal/joinSaid";
import { Judge } from "src/utils/internal/Judge";
import { Links } from "src/utils/internal/Links";
import { isWrappedAlike } from "src/utils/internal/isWrappedAlike";
import { keepWrap } from "src/utils/internal/keepWrap";
import { listNear } from "src/utils/internal/listNear";
import { listOthers } from "src/utils/internal/listOthers";
import { listClues } from "src/utils/internal/listClues";
import { listLeaves } from "src/utils/internal/listLeaves";
import { listObjects } from "src/utils/internal/listObjects";
import { listSources } from "src/utils/internal/listSources";
import { Mistake } from "src/utils/internal/Mistake";
import { omitLiteral } from "src/utils/internal/omitLiteral";
import { restore } from "src/utils/internal/restore";
import { Situation } from "src/utils/internal/Situation";
import { NOTHING_TAKEN } from "src/utils/internal/NOTHING_TAKEN";
import { nameShown } from "src/utils/internal/nameShown";
import { open } from "src/utils/internal/open";
import { PATIENCE } from "src/utils/internal/PATIENCE";
import { rotate } from "src/utils/internal/rotate";
import { sortMembers } from "src/utils/internal/sortMembers";
import { toClueTry } from "src/utils/internal/toClueTry";
import { toInnerBase } from "src/utils/internal/toInnerBase";
import { toNextTry } from "src/utils/internal/toNextTry";
import { toObject } from "src/utils/internal/toObject";
import { toText } from "src/utils/internal/toText";
import { toWho } from "src/utils/internal/toWho";
import { TRIES } from "src/utils/internal/TRIES";
import { wasShownWrong } from "src/utils/internal/wasShownWrong";
import { WRAPS } from "src/utils/internal/WRAPS";

/** Looking for somebody else makes all those again that they need, so it costs as much as so many tries. */
const WISH = 20;
/** So many clues, the most likely ones, may also ask for somebody else. */
const ASKING = 10;

/** How often a part looks for somebody who is like it. */
const WISHES = 12;
/** So much of a path without an end is shown. */
const SHOWN = 4;

/** Whom a part looks for. */
type Search = {
  /** What it needs them to say. */
  wish: PlainObject;
  /** Whether nobody who is there will do. */
  isNew: boolean;
  /** Whether they say it even where something else would be worked out. */
  isFirm: boolean;
};

const ANYBODY: Search = { wish: {}, isNew: false, isFirm: false };

const isFunction = (value: unknown): value is (...args: unknown[]) => unknown =>
  typeof value === "function";

const toOuter = ({ path, names, ...rest }: Place): Place => ({
  ...rest,
  path: path.split(".").slice(0, -1).join("."),
  names: names.slice(0, -1),
});

/** What only another state knows is a field all the same, also where this one is open. */
const toBaseOfUnion = (shape: UnionShape, base: Base | null) => {
  if (base === null) {
    return null;
  }

  return { others: listOthers(shape, base.value), ...base };
};

const orThrow = (value: unknown) => {
  if (value instanceof DeadEnd) {
    throw value;
  }

  return value;
};

const omit = (value: PlainObject, names: string[]): PlainObject =>
  Object.fromEntries(
    Object.entries(value).filter(([name]) => !names.includes(name)),
  );

/** The id of the whole is not said by hand, whatever is said of the others in it. */
const nameAllShown = (
  over: unknown,
  shown: unknown,
  origins: WeakMap<object, Origin>,
) => {
  if (!isPlain(over) || origins.has(over)) {
    return over;
  }

  return Object.fromEntries(
    Object.entries(over).map(([name, one]) => [
      name,
      nameShown(one, getField(shown, name), origins),
    ]),
  );
};

const isEmpty = (some: PlainObject) => Object.keys(some).length === 0;

/** Whether there is nothing to change in a real thing, so that it can stay that very one. */
const canStay = (known: unknown, value: unknown) =>
  hasParts(known) &&
  WRAPS.has(known) &&
  isSame(known, value) &&
  isWrappedAlike(known, value);

/** An instance of a class may hold more than its fields. So the one that was given by hand stays, and so does the one that an earlier version had. */
const keepReal = (value: unknown, { over, base, isRoot }: Task) => {
  if (canStay(over, value)) {
    return over;
  }

  const before = base?.value;
  const isInstance = hasParts(before) && WRAPS.get(before)?.is === "object";

  if (isInstance && !isRoot && canStay(before, value)) {
    return before;
  }

  return value;
};

/** What of a set counts for what is inside of one of its items: the keys for a key and for whoever has it as their id, and nothing for anything else. */
const toInnerTaken = (shape: ListShape, { taken }: Task, spot: number) => {
  if (!isOneThing(shape)) {
    return NOTHING_TAKEN;
  }

  if (spot > 0 && !isById(shape)) {
    return NOTHING_TAKEN;
  }

  const items = taken.items.flatMap((one) => {
    if (!isList(one)) {
      return [];
    }

    return one.slice(0, 1);
  });

  return { ...taken, items };
};

/** Each value of an enum is in a set only once, so the next one is one of the others. */
const dropTaken = (members: Shape[], { over, taken }: Task) => {
  const free = members.filter(
    (one) => one.is !== "literal" || !taken.items.includes(one.value),
  );

  if (over !== undefined || free.length === 0) {
    return members;
  }

  return free;
};

/** Whoever stands at a key has it as their id, also where only something else is said of them. */
const joinKey = (shape: ListShape, over: unknown[]) => {
  const [key, value] = over;

  if (!isById(shape) || !isPlain(value) || value["id"] !== undefined) {
    return over;
  }

  return [key, keepWrap(value, { ...value, id: key })];
};

/** What may be there only once: all of an item, or its key in a map. */
const toKey = ({ of }: ListShape, item: unknown) => {
  const isPair = of.is === "list" && of.each !== undefined && isOneThing(of);

  if (isPair && isList(item)) {
    return item[0];
  }

  return item;
};

/** Whether each of its items is there only once, which a list with another name does not ask for. */
const isSet = (shape: ListShape) => {
  if (shape.wrap === undefined || isOneThing(shape)) {
    return false;
  }

  return shape.wrap.open(shape.wrap.close([0, 0]))?.length !== 2;
};

const isOfKind = (shape: Shape, value: unknown) =>
  shape.is === "list" &&
  isList(value) &&
  shape.wrap?.kind === WRAPS.get(value)?.wrap?.kind;

const canBeNothing = (shape: Shape): boolean => {
  if (shape.is === "union") {
    return shape.of.some(canBeNothing);
  }

  return shape.is === "literal" && shape.value === undefined;
};

/** A class or a set. Inside of Faux it is still a plain thing. */
const wrapAs = (shape: ObjectShape | ListShape, value: unknown) => {
  if (shape.wrap !== undefined && hasParts(value)) {
    WRAPS.set(value, shape);
  }

  return value;
};

/** Fills one fake, once. Whether the whole is right is for its schema to say. */
export class Filler {
  #place: Workplace;
  #attempt: Attempt;
  #judge: Judge;
  #situation: Situation;
  #links: Links;
  #said = new Set<string>();
  #first: First | null = null;
  /** What came out when a function was shown something else. */
  #found: Before | null = null;
  /** How many values followed a clue so far. */
  #followed = 0;
  /** How often a clue passed somebody who came only for this one, and may as well be somebody else. */
  #passed = 0;

  constructor(workplace: Workplace, attempt: Attempt) {
    this.#place = workplace;
    this.#attempt = attempt;
    this.#judge = new Judge(workplace.view, workplace.origins);
    this.#situation = new Situation(attempt, workplace.view, this.#judge);
    this.#links = new Links(workplace, this.#judge);
  }

  /** `given` is what the user passed, one after the other, and `before` an earlier version of the same row. */
  run(given: unknown[], before: Before | null) {
    const { entity, turn } = this.#attempt;
    const { shape } = entity;
    const { ledger, frame } = this.#place;
    const mark = ledger.mark();
    const size = ledger.getSize();
    const draft = this.#runOnce(given, before);
    const { value, said } = draft;
    const answers = [...frame.answers.values()];
    const isWrong = answers.some((one) => wasShownWrong(shape, one, value));

    if (!isPlain(value) || !isWrong || !isMet(shape, value)) {
      return draft;
    }

    // Now it is known what is right, so the function is asked again, about that.
    this.#found = { value: answers.reduce(hideSaid, value), said, turn };
    this.#hide(mark, size);
    frame.answers.clear();

    return this.#runOnce(given, before);
  }

  #runOnce(given: unknown[], before: Before | null) {
    const { entity, index, seed, turn } = this.#attempt;
    const { origins, ledger, view, frame } = this.#place;
    let over: unknown;
    let earlier = before;

    const ask = (one: (...args: unknown[]) => unknown, position: number) => {
      const shown = this.#preview(over, this.#found ?? earlier);
      const tools = createTools(`${seed}/given/${position}/${turn}`, index);
      const said = open(entity.shape, one(close(entity.shape, shown), tools));

      return { shown, said };
    };

    for (const [position, one] of given.entries()) {
      let next = open(entity.shape, one);

      if (isFunction(one)) {
        const answer = frame.answers.get(position) ?? ask(one, position);
        const { shown, said } = answer;

        frame.answers.set(position, answer);
        over = nameAllShown(over, shown, origins);
        next = said;

        // What it was shown is what there is in the end, as far as nobody says something else.
        earlier = { value: shown, said: earlier?.said ?? new Set(), turn };
      }

      const origin = isPlain(next) ? origins.get(next) : undefined;

      if (isPlain(next) && origin?.entity === entity && origin.said !== null) {
        earlier = { value: next, said: origin.said };
        over = isPlain(over) ? omit(over, Object.keys(next)) : undefined;
      } else if (next !== undefined) {
        over = joinSaid(over, next, {
          origins,
          ledger,
          view,
          shape: entity.shape,
          name: "",
          link: entity,
          isRoot: true,
        });
      }
    }

    return this.#fillWhole(over, earlier);
  }

  /** What a function of the user is given to look at. Nothing of it stays. */
  #preview(over: unknown, before: Before | null) {
    const { ledger } = this.#place;
    const mark = ledger.mark();
    const size = ledger.getSize();

    const { value } = fillCircle(this.#place, () =>
      this.#fillWhole(over, before),
    );

    this.#hide(mark, size);

    return value;
  }

  /** Nothing of it stays, but whoever a function was shown comes back as they were. */
  #hide(mark: number, size: number) {
    const { ledger, frame } = this.#place;

    frame.lost = [...frame.lost, ...frame.needs];
    frame.shown = [...frame.shown, ...ledger.getSince(size)];
    ledger.undo(mark);
    frame.last = null;
    frame.isTorn = false;
  }

  #fillWhole(over: unknown, given: Before | null): Draft {
    const { entity, turn } = this.#attempt;
    const { ledger, frame } = this.#place;

    // Somebody who says an id that is there already means that one.
    const before: Before | null =
      given ?? ledger.find(entity, getField(over, "id"));

    const names = isPlain(over) ? Object.keys(over) : [];
    const said = names.filter((name) => !frame.asked.has(name));

    this.#said = new Set([...(before?.said ?? []), ...said]);
    this.#first = null;
    frame.id = undefined;

    const value = this.#fill(entity.shape, {
      place: { path: "", names: [], spots: [], depth: 0 },
      over,
      base:
        before === null
          ? null
          : {
              value: before.value,
              knows: () => true,
              isFirm: false,
              isNew: false,
              turn: before.turn ?? 0,
            },
      salt: turn === 0 ? "" : `${turn}/`,
      turn,
      rule: { loops: 0, turn, salt: "" },
      around: [],
      loops: 0,
      canPart: true,
      near: [],
      clues: [],
      sources: [],
      canAsk: false,
      taken: NOTHING_TAKEN,
      link: null,
      known: null,
      isRoot: true,
    });

    return { id: frame.id, value, said: this.#said, first: this.#first };
  }

  /** A part with a rule of its own is tried again by itself, so that one unlucky part does not cost the whole. */
  #fill(shape: Shape, task: Task, most = countTries(shape)): unknown {
    const { ledger, budget, frame, origins, view } = this.#place;
    const { experience } = frame;
    const { loops } = task;
    // One try is one try, so that each member of a union gets the first of them.
    const hasClues = most > 1 && budget.canFollow();
    let tries = hasClues && experience.needsClue(shape, task) ? 1 : most;
    let clues = hasClues ? listClues(shape) : [];
    const passed = this.#passed;
    let canAsk = false;
    const count = frame.needs.length;
    const spent = budget.getSpent();
    let first: First | null = null;
    let last: unknown;
    let repeats = 0;

    for (let turn = 0; ; turn += 1) {
      const mark = ledger.mark();

      const [now = []] = turn < tries ? [] : clues;
      const followed = this.#followed;
      const before = budget.getSpent();
      const isUsual = now.length === 0;

      const value = this.#fillTogether(
        shape,
        isUsual ? toNextTry(task, turn) : toClueTry({ ...task, canAsk }, now),
      );

      const isDone = isMet(shape, value);
      const isAgain = turn > 0 && isSame(last, value);
      const mode = this.#situation.getMode({ loops, turn: task.turn + turn });
      const isLate = isAgain && turn > PATIENCE && isUsual;
      const isRepeat = isLate && mode === "usual";

      last = value;
      repeats = isRepeat ? repeats + 1 : 0;

      if (!isUsual) {
        clues = budget.canFollow()
          ? dropClue(clues, this.#followed > followed)
          : [];
      }

      // Chance gives the same again and again, so it is the turn of the clues. Where everything was said, there is nothing to follow.
      if (repeats >= PATIENCE) {
        tries = turn + 1;
      }

      const isOver = turn + 1 >= tries && clues.length === 0;

      // Only now and only once, because it takes many tries to find somebody else.
      if (
        isOver &&
        this.#attempt.turn === 0 &&
        !canAsk &&
        this.#passed > passed
      ) {
        canAsk = true;
        clues = budget.canFollow() ? listClues(shape).slice(0, ASKING) : [];
      }

      const isLast = isOver && clues.length === 0;
      const isInVain = isLast || isAgain;

      if (!isDone && isInVain) {
        this.#blame(value, task);
      }

      if (!isDone) {
        const needs = frame.needs.slice(count);

        first = first ?? { value, needs, done: null };
      }

      if (task.isRoot) {
        this.#first = this.#first ?? first;
      }

      // A part of a row says what the row says.
      const isOwn = isPlain(value) && !origins.has(value);

      if (isDone && turn > 0) {
        giveBack({ ledger, budget }, spent);
      }

      if (isDone && most > 1) {
        experience.add(shape, task, !isUsual);
      }

      if (isDone && first !== null && isOwn) {
        return restore({
          view,
          judge: this.#judge,
          shape,
          around: task.known,
          first: first.value,
          last: value,
          needs: [...first.needs, ...frame.needs.slice(count)],
          isFixed: (name) => getField(task.over, name) !== undefined,
          isRight: (one) => isMet(shape, one),
        });
      }

      if (isLast || isDone || !budget.spend()) {
        return value;
      }

      ledger.undo(mark);

      if (!isUsual) {
        budget.moveToClues(before);
      }
    }
  }

  /** A part of somebody who is still being made cannot be right as long as they are who they are. Another try would only be in vain, so it is their turn. */
  #blame(value: unknown, { over, place }: Task) {
    const { origins, findOpen } = this.#place;
    const origin = isPlain(value) ? origins.get(value) : undefined;

    const open =
      origin === undefined ? null : findOpen(origin.entity, origin.id);

    if (open === null || over !== undefined) {
      return;
    }

    throw new Clash(
      {
        code: "REFUSED",
        message: `a rule of ${this.#situation.getName(place)}, which is a part of it, refuses ${toText(value)}`,
      },
      open,
    );
  }

  /** One try. Where the rule takes it as well when all belong to the same one, nobody comes who is there for no reason. */
  #fillTogether(shape: Shape, task: Task) {
    const { ledger } = this.#place;
    const mark = ledger.mark();
    const parted = this.#links.getParted();
    const value = this.#fillOnce(shape, task);
    const isParted = this.#links.getParted() > parted;

    if (!isParted || !hasRule(shape) || !isMet(shape, value)) {
      return value;
    }

    ledger.undo(mark);

    const other = this.#fillOnce(shape, { ...task, canPart: false });

    if (isMet(shape, other)) {
      return other;
    }

    ledger.undo(mark);

    return this.#fillOnce(shape, task);
  }

  #fillOnce(shape: Shape, around: Task) {
    const { key } = shape;
    const again = around.around.filter((one) => one === key).length;
    // Three things that hold each other in many ways are a forest, although each of them is there only twice.
    const isLoop = shape.is === "object" && again > 0;

    const task = {
      ...around,
      around: [...around.around, key],
      loops: isLoop ? around.loops + 1 : Math.max(around.loops, again),
    };

    if (task.place.depth > ENDLESS) {
      throw new DeadEnd({
        code: "NO_VALUE",
        message: `${this.#situation.getName(task.place).split(".").slice(0, SHOWN).join(".")}… holds itself without an end, so nobody can make one. Something on the way has to be optional, null or a list that may be empty.`,
      });
    }

    const owner = this.#links.findOwner(shape, task);

    if (owner === null) {
      return keepReal(this.#fillPart(shape, task), task);
    }

    if (isIdShape(shape)) {
      return this.#fillLinkedId(owner, shape, task);
    }

    return keepReal(this.#fillLinkedPart(owner, shape, task), task);
  }

  #fillPart(shape: Shape, task: Task): unknown {
    if (shape.is === "literal") {
      if (task.over === undefined) {
        return shape.value;
      }

      return task.over;
    }

    if (shape.is === "value") {
      return this.#fillLeaf(shape, task);
    }

    if (shape.is === "link") {
      throw this.#situation.toDeadEnd(shape, task.place);
    }

    if (shape.is === "object") {
      const value = this.#fillObject(shape, this.#withBase(shape, task));

      return wrapAs(shape, value);
    }

    if (shape.is === "list") {
      const value = this.#fillList(shape, this.#withBase(shape, task));

      return wrapAs(shape, value);
    }

    if (shape.is === "union") {
      const value = this.#fillUnion(shape, this.#withBase(shape, task));

      if (isNobody(shape, value)) {
        this.#links.rememberNobody(shape, task);
      }

      return value;
    }

    return assertUnreachable(shape);
  }

  #fillLeaf(shape: ValueShape, task: Task) {
    const { place, over, base, turn, near } = task;

    if (over !== undefined) {
      return over;
    }

    const wanted = this.#follow(shape, task);

    // What an earlier version had is what the rule refuses, so a clue goes before it.
    const isOld = base !== null && wanted === undefined;

    if (isOld && this.#situation.canKeep(shape, base, task)) {
      return base.value;
    }

    const written = isWrittenAlike(shape, turn) ? toOuter(place) : place;

    const seed = this.#situation.getSeed({ ...task, place: written });

    // An id tells one from another, and the longest one would be the same for all.
    const mode =
      getLastName(place) === "id" ? "usual" : this.#situation.getMode(task);

    const value = fillValue({
      shape,
      place: written,
      attempt: this.#attempt,
      mode,
      seed,
      turn,
      values: this.#place.values,
      ask: () => this.#ask(shape, task),
      wanted,
      near: listNear({
        shape,
        near,
        turn,
        number: createNumber(`${this.#situation.getSeed(task)}/near`),
      }),
      taken: task.taken.items,
    });

    if (value === undefined) {
      throw this.#situation.toDeadEnd(shape, place);
    }

    return value;
  }

  /** Whoever was there before stays as they are. Somebody who came only for this part may be somebody else, and whoever is like the clue is looked for. */
  #follow(shape: ValueShape, task: Task) {
    const { base } = task;

    if (base !== null && base.isFirm && !base.isNew) {
      return undefined;
    }

    const wanted = task.clues
      .map((clue) => followClue(shape, clue, task))
      .find((one) => one !== undefined);

    if (wanted === undefined) {
      return undefined;
    }

    if (base?.isNew === true && !task.canAsk) {
      this.#passed += 1;

      return undefined;
    }

    this.#followed += 1;

    return wanted;
  }

  /** What `about` says that a good one looks like. It is written by hand, so a wrong one is a mistake and not passed over. */
  #ask(shape: Shape, task: Task, index = this.#situation.count(task)): unknown {
    const known = this.#place.view.getKnown(shape);

    const say = known?.value ?? null;

    if (say === null) {
      return undefined;
    }

    const value = open(
      shape,
      say(createTools(`${this.#situation.getSeed(task)}/about`, index)),
    );

    const isRight =
      this.#judge.canHold(shape, value, getLastName(task.place)) &&
      isWholeRight(shape, value);

    if (!isRight) {
      throw this.#situation.toMistake(value, task.place);
    }

    return value;
  }

  /** The same for something with parts. What is said by hand still wins, and a row has an id of its own. */
  #withBase(shape: Shape, task: Task): Task {
    if (task.base !== null || this.#situation.getMode(task) !== "usual") {
      return task;
    }

    const value = this.#ask(shape, task);

    if (value === undefined) {
      return task;
    }

    const knows = (name: string) => {
      const isOwnId = task.isRoot && name === "id";

      return !isOwnId && getField(value, name) !== undefined;
    };

    return {
      ...task,
      base: { value, knows, isFirm: false, isNew: false, turn: 0 },
    };
  }

  #fillList(shape: ListShape, task: Task) {
    const { place, over, base } = task;

    const isOne = isOneThing(shape);

    const fillAt = (spot: number, one: unknown, old: unknown) =>
      this.#fill(shape.each?.[spot] ?? shape.of, {
        ...task,
        place: isOne ? place : atSpot(place, spot),
        link: spot === 0 ? this.#links.findOwnerOfKey(shape, task) : task.link,
        over: one,
        base: toInnerBase(base, old),
        taken: toInnerTaken(shape, task, spot),
        known: null,
        isRoot: false,
      });

    // Something plain that nobody could open is no set, although it may look like one.
    if (shape.wrap !== undefined && hasParts(over) && !WRAPS.has(over)) {
      throw this.#situation.toBroken(shape.wrap.kind, over, place);
    }

    const old = this.#getOldList(shape, task);

    if (isList(over)) {
      return joinKey(shape, over).map((one: unknown, spot) => {
        // A record that says of a name that nothing is there.
        if (one === undefined && canBeNothing(shape.each?.[spot] ?? shape.of)) {
          return one;
        }

        return fillAt(
          spot,
          one,
          base?.isFirm === true ? old?.[spot] : undefined,
        );
      });
    }

    if (over !== undefined) {
      return over;
    }

    if (isById(shape)) {
      const value = fillAt(1, undefined, old?.[1]);

      // Whoever stands there comes first, because not everybody can.
      return [getField(value, "id") ?? fillAt(0, undefined, old?.[0]), value];
    }

    if (old !== null) {
      return old.map((one, spot) => fillAt(spot, undefined, one));
    }

    const count = this.#links.isClosed(shape.of, task)
      ? shape.least
      : countItems({
          shape,
          mode: this.#situation.getMode(task),
          nesting: place.spots.length,
          turn: getGrowth(task).turn,
          number: createNumber(`${this.#situation.getSeed(task)}/count`),
        });

    const fillAll = () => {
      if (isSet(shape)) {
        return this.#fillDifferent(shape, count, task);
      }

      return Array.from({ length: count }, (_, spot) =>
        fillAt(spot, undefined, undefined),
      );
    };

    if (shape.least === 0) {
      return this.#orElse(fillAll, () => []);
    }

    return fillAll();
  }

  /** In a set, and by its key in a map, each is there only once. As long as there are not enough, one that is there already is another one. */
  #fillDifferent(shape: ListShape, count: number, task: Task) {
    const { ledger, budget } = this.#place;
    const { place, salt, loops } = task;

    const add = (items: unknown[], _: unknown, spot: number): unknown[] => {
      for (let turn = 0; ; turn += 1) {
        const mark = ledger.mark();
        const again = turn === 0 ? salt : `${salt}other ${turn}.`;

        const next = this.#fill(shape.each?.[spot] ?? shape.of, {
          ...task,
          place: atSpot(place, spot),
          over: undefined,
          base: null,
          turn: task.turn + turn,
          taken: { items, isShort: items.length < shape.least },
          salt: again,
          rule: turn === 0 ? task.rule : { loops, turn, salt },
          known: null,
          isRoot: false,
        });

        const isAgain = items.some((one) =>
          isSame(toKey(shape, one), toKey(shape, next)),
        );

        if (!isAgain) {
          return [...items, next];
        }

        const isShort = items.length < shape.least;
        const isLast = turn >= TRIES || !budget.spend();

        // Two objects with the same in them are two for a set. That is better than one too few.
        if (isShort && isLast) {
          return [...items, next];
        }

        ledger.undo(mark);

        if (!isShort) {
          return items;
        }
      }
    };

    return Array.from({ length: count }).reduce(add, []);
  }

  #getOldList(shape: ListShape, task: Task) {
    const { base } = task;

    if (base === null || !this.#situation.canKeep(shape, base, task)) {
      return null;
    }

    if (!isList(base.value)) {
      return null;
    }

    return base.value;
  }

  #fillUnion(shape: UnionShape, task: Task): unknown {
    const { place, over } = task;
    const name = getLastName(place);

    const right = shape.of.filter(
      (one) => isPossible(one) && this.#judge.canHold(one, over, name),
    );

    if (right.length === 0) {
      return this.#refuse(shape, task);
    }

    const alike =
      over === undefined ? this.#links.listAlike(right, task) : right;

    const possible = dropTaken(alike, task);

    const base = this.#situation.isGivingWay(task)
      ? null
      : toBaseOfUnion(shape, task.base);

    const closest = this.#judge.getClosest(possible, over, name);

    const members =
      base === null
        ? this.#preferOpen(closest, task)
        : this.#judge.getOrigin(closest, base.value, name);

    const sorted = sortMembers(members, {
      mode: this.#situation.getMode(task),
      turn: getGrowth(task).step,
      number: createNumber(
        `${this.#situation.getSeed({ ...task, salt: task.rule.salt })}/member`,
      ),
      again: createNumber(`${this.#situation.getSeed(task)}/member`),
    });

    // A rule may want one of them, so each has one try before any of them has more. The first one without a rule needs no luck, so nobody goes before it.
    const sure = sorted.findIndex((one) => !hasRule(one));
    const lucky = sure === -1 ? sorted : sorted.slice(0, sure);
    const once = lucky.map((one) => ({ one, tries: 1 }));

    const often = sorted.map((one) => ({ one, tries: countTries(one) }));

    return this.#fillFirst(shape, [...once, ...often], {
      ...task,
      base,
      known: joinKnown(task.known, this.#place.view.getKnown(shape)),
    });
  }

  /** Rather nothing than an id of somebody who cannot be there yet. */
  #preferOpen(members: Shape[], task: Task) {
    if (task.over !== undefined) {
      return members;
    }

    const open = members.filter((one) => !this.#links.isClosed(one, task));

    if (open.length === 0) {
      return members;
    }

    return open;
  }

  #fillFirst(
    union: UnionShape,
    members: { one: Shape; tries: number }[],
    task: Task,
  ): unknown {
    const { ledger, budget } = this.#place;

    for (const [at, { one, tries }] of members.entries()) {
      const mark = ledger.mark();
      const value = catchDeadEnd(() => this.#fill(one, task, tries));
      const isLast = at === members.length - 1;

      if (!(value instanceof DeadEnd) && isMet(one, value)) {
        return value;
      }

      if (isLast || !budget.spend()) {
        return orThrow(value);
      }

      ledger.undo(mark);
    }

    throw this.#situation.toDeadEnd(union, task.place);
  }

  /** No member can have what was said. Where one thing is wrong in all of them, the closest one is filled anyway, because whoever looks at that part has the better words for it. */
  #refuse(shape: UnionShape, task: Task) {
    const { place, over } = task;

    if (over === undefined) {
      throw this.#situation.toDeadEnd(shape, place);
    }

    const list = shape.of.find((one) => isOfKind(one, over));

    if (list !== undefined) {
      return this.#fill(list, task);
    }

    const objects = listObjects(shape);
    const [closest] = this.#judge.getClosest(objects, over, getLastName(place));

    if (!isPlain(over) || closest === undefined) {
      return over;
    }

    this.#situation.checkFields(shape, over, place);

    const isWrongInAll = Object.entries(over).some(([name, value]) =>
      objects.every((one) => !this.#judge.canHoldIn(one, name, value)),
    );

    if (isWrongInAll) {
      return this.#fill(closest, task);
    }

    throw new FauxError({
      code: "NO_BRANCH",
      message: `No ${this.#situation.getName(place)} has all of this together: ${toText(over)}.`,
    });
  }

  #fillObject(shape: ObjectShape, { known, ...rest }: Task) {
    const { place, over, isRoot } = rest;

    const task = {
      ...rest,
      base: this.#situation.getBase(shape, { known, ...rest }),
      near: [...new Set([...listLeaves(over), ...rest.near])],
      known: joinKnown(known, this.#place.view.getKnown(shape)),
    };

    if (over !== undefined && !isPlain(over)) {
      return over;
    }

    if (over !== undefined) {
      this.#situation.checkFields(shape, over, place);
    }

    const fields = isRoot
      ? this.#place.frame.fields
      : new Map<string, unknown>();

    if (isRoot) {
      this.#place.frame.done.clear();
    }

    fields.clear();

    const { clues } = rest;
    const isLate = clues.some(({ is }) => is === "sum" || is === "member");

    const getRank = ({ name, shape: inner }: ObjectShape["fields"][number]) => {
      if (isRoot && name === "id") {
        return 0;
      }

      if (getField(over, name) !== undefined) {
        return 1;
      }

      if (this.#place.view.isIdOfOther(inner, name)) {
        return 4;
      }

      if (isLate && inner.is === "value") {
        return 3;
      }

      return 2;
    };

    // The id first, for whoever needs this one in a circle. Then what was said, because the rest may belong to the same customer. What a list may have a say in waits for it. The ids of others come last, because a part of the same one may ask for more.
    const sorted = [...shape.fields].sort((a, b) => getRank(a) - getRank(b));

    for (const field of sorted) {
      const sources = [...listSources(clues, fields), ...rest.sources];

      this.#fillField(field, { ...task, sources }, fields);

      if (isRoot) {
        this.#place.frame.done.add(field.name);
      }
    }

    this.#fillOthers(shape, task, fields);
    this.#workOut(shape, task, fields);

    return toObject(shape, fields);
  }

  /** What somebody said besides the fields of an open object, now or of an earlier version. */
  #fillOthers(shape: ObjectShape, task: Task, fields: Map<string, unknown>) {
    const { rest } = shape;
    const { over, base, place } = task;

    if (rest === undefined) {
      return;
    }

    const said = listOthers(shape, over);
    const before = base?.others ?? listOthers(shape, base?.value);

    for (const name of new Set([...before, ...said])) {
      const inner = {
        ...task,
        place: atField(place, name),
        over: getField(over, name),
        base: toInnerBase(base, getField(base?.value, name)),
        taken: NOTHING_TAKEN,
        link: null,
        known: null,
        isRoot: false,
      };

      const isAway = inner.base === null || said.includes(name);

      if (inner.over !== undefined || !isAway) {
        fields.set(name, this.#fill(rest(), inner));
      }
    }
  }

  #fillField(
    { name, isOptional, shape }: ObjectShape["fields"][number],
    around: Task,
    fields: Map<string, unknown>,
  ) {
    const task = this.#withHeard(around);
    const { base, over, isRoot } = task;
    const isSaid = isPlain(over) && Object.hasOwn(over, name);

    const inner: Task = {
      ...task,
      place: atField(task.place, name),
      over: getField(over, name),
      base: base?.knows(name)
        ? toInnerBase(base, getField(base.value, name))
        : null,
      taken: NOTHING_TAKEN,
      link: this.#getLink(task, name),
      known: null,
      isRoot: false,
    };

    const isOpenToChance = !isSaid && inner.base === null;
    const refused = this.#getRefused(task, name);

    if (isOptional && isSaid && inner.over === undefined) {
      return;
    }

    const omitted = isOptional ? [undefined, ...refused] : refused;
    const present = omitted.reduce<Shape>(omitLiteral, shape);

    // Without a way to say that nobody is there, it says nothing.
    const isNobodyThere =
      isOptional && !isSaid && this.#links.isSomebody(shape, inner) === false;

    if (isNobodyThere && !canBeNobody(present)) {
      return;
    }

    const canMiss =
      isOptional && isOpenToChance && !refused.includes(undefined);

    if (canMiss && this.#isMissing(present, inner, task)) {
      return;
    }

    if (isRoot && name === "id") {
      const id = this.#fillOwnId(shape, inner);

      this.#place.frame.id = id;
      fields.set(name, id);

      return;
    }

    const fill = () => {
      fields.set(name, this.#fill(present, inner));
    };

    if (!isOptional || !isOpenToChance) {
      fill();

      return;
    }

    this.#orElse(fill, () => {
      fields.delete(name);
    });
  }

  /** What a field of the row may not have, because the part that needs this row cannot say that. */
  #getRefused({ isRoot }: Task, name: string) {
    if (!isRoot) {
      return [];
    }

    return this.#place.frame.refused.get(name) ?? [];
  }

  /** Whoever needs this one in a circle may know already what it has, and what not. */
  #withHeard(task: Task): Task {
    const { told, last } = this.#place.frame;

    if (task.isRoot && last !== null) {
      const value = toWho(last.value, this.#place.origins);

      return {
        ...task,
        base: {
          value,
          knows: () => true,
          isFirm: true,
          isNew: false,
          turn: 0,
        },
      };
    }

    if (!task.isRoot || task.base !== null) {
      return task;
    }

    // Whoever says something else by hand means somebody else.
    const heard = new Map(
      [...told].filter(([name, value]) => {
        const said = getField(task.over, name);

        return said === undefined || isPartOf(said, value);
      }),
    );

    return {
      ...task,
      base: {
        value: Object.fromEntries(heard),
        knows: (name) => heard.has(name),
        isFirm: false,
        isNew: false,
        turn: 0,
      },
    };
  }

  #isMissing(shape: Shape, inner: Task, { base, isRoot }: Task) {
    const name = getLastName(inner.place);
    const mode = this.#situation.getMode(inner);

    if (isRoot && name === "id") {
      return mode === "smallest" && !this.#place.frame.isNeeded;
    }

    // It was missing before, or it is missing in the row that this is a part of.
    if (
      base?.knows(name) === true &&
      !this.#situation.isGivingWay({ ...inner, base })
    ) {
      return true;
    }

    if (this.#links.isClosed(shape, inner)) {
      return true;
    }

    const number = createNumber(`${this.#situation.getSeed(inner)}/there`);

    return isLeftOut({ mode, turn: getGrowth(inner).turn, number });
  }

  #getLink({ known }: Task, name: string) {
    const link = known?.links.get(name);

    if (link === undefined) {
      return null;
    }

    return this.#place.view.getKind(link);
  }

  /** What a part asked of its row is only a wish, until nobody can be found for whom it is worked out like that. */
  #isSaid({ over, isRoot }: Task, name: string) {
    const { asked, isFirm } = this.#place.frame;

    if (isRoot && !isFirm && asked.has(name)) {
      return false;
    }

    return isPlain(over) && Object.hasOwn(over, name);
  }

  /** What is worked out from the rest, once that is there. What somebody said by hand stays, also in a later version. */
  #workOut(shape: ObjectShape, task: Task, fields: Map<string, unknown>) {
    const { place, base, isRoot } = task;
    const { frame } = this.#place;
    const { entity } = this.#attempt;

    for (const [name, one] of task.known?.fields ?? []) {
      const isSaid = this.#isSaid(task, name);
      const wasSaid = isRoot && this.#said.has(name);
      const isRead = base?.isFirm === true && base.knows(name);
      const isElsewhere = findFields(shape, name).length === 0;

      if (isSaid || wasSaid || isRead || isElsewhere) {
        continue;
      }

      const seed = this.#situation.getSeed({
        ...task,
        place: atField(place, name),
      });

      const tools = createTools(`${seed}/field`, this.#attempt.index);

      const shown = close(shape, wrapAs(shape, toObject(shape, fields)));
      const said = isFunction(one) ? one(shown, tools) : one;
      const at = atField(place, name);

      // The field may have several shapes, one in each state.
      const value = open(
        { key: name, is: "union", of: findFields(shape, name) },
        said,
      );

      if (!this.#judge.canHoldIn(shape, name, value)) {
        const error = this.#situation.toMistake(value, at);

        throw isFunction(one) ? new Mistake(error, frame) : error;
      }

      const isOwnId = isRoot && name === "id";

      if (isOwnId && value !== frame.id && this.#place.isTaken(entity, value)) {
        throw new DeadEnd({
          code: "NO_ID_LEFT",
          message: `\`about\` says ${toText(value)} for ${this.#situation.getName(at)}, and that one is taken.`,
        });
      }

      if (value === undefined) {
        fields.delete(name);
      } else {
        fields.set(name, value);
      }

      if (isOwnId) {
        frame.id = value;
      }
    }
  }

  #fillOwnId(shape: Shape, task: Task) {
    const { entity, turn } = this.#attempt;
    const { over, base } = task;

    if (over !== undefined) {
      return over;
    }

    if (base !== null) {
      return base.value;
    }

    // The try before this one had an id, too, and nobody is in their own way.
    this.#place.frame.id = undefined;

    const id = createId({
      shape,
      // A new try keeps its id, until it looks as if the id were the problem.
      attempt: { ...this.#attempt, turn: turn > TRIES / 2 ? turn : 0 },
      ask: (index) => this.#ask(shape, task, index),
      isTaken: (one) =>
        this.#place.isTaken(entity, one) || this.#place.isShown(entity, one),
    });

    if (id === undefined) {
      return this.#fill(shape, task);
    }

    return id;
  }

  #fillLinkedId(owner: Entity, shape: Shape, task: Task) {
    const { over, base } = task;
    const isId = shape.is !== "link" || shape.field === "id";

    const bond = isId ? this.#links.findBond(owner, task) : undefined;

    const isKept =
      base !== null &&
      [undefined, base.value].includes(bond) &&
      this.#situation.canKeep(shape, base, task);

    const known = over === undefined && isKept ? base.value : over;

    if (known !== undefined) {
      if (isId) {
        this.#links.remember(owner, task, known);
      }

      return known;
    }

    const linked = this.#links.link(owner, shape, {
      task,
      id: undefined,
      said: {},
      isWanted: false,
      ...ANYBODY,
    });

    if (linked.id === undefined) {
      return this.#fillPart(shape, task);
    }

    const field = shape.is === "link" ? shape.field : "id";
    const value = isId ? linked.id : getField(linked.value, field);

    linked.tell(field, value);

    return value;
  }

  /** The id and the name of a customer are those of a real one. Where the part cannot say what the real one has, such as no name, it belongs to somebody who is like the part. */
  #fillLinkedPart(owner: Entity, shape: Shape, task: Task) {
    const { over } = task;
    const { ledger, budget, frame } = this.#place;

    if (over !== undefined && !isPlain(over)) {
      return over;
    }

    const count = frame.needs.length;
    const mark = ledger.mark();
    let search = ANYBODY;
    let again = task;
    let made = this.#fillPartOf(owner, shape, task, search);

    for (
      let turn = 1;
      turn <= WISHES && !isEmpty(made.news) && budget.spend(WISH);
      turn += 1
    ) {
      const { news } = made;
      const salt = `${task.salt}wish ${turn}.`;

      // What was wished for and did not come is worked out from something else.
      const isInVain = Object.keys(news).every((name) =>
        Object.hasOwn(search.wish, name),
      );

      // Another one may be wrong in something else, so what was wished for adds up.
      search = { ...search, wish: { ...search.wish, ...news } };

      if (isInVain) {
        again = { ...task, salt };
      }

      this.#takeBack(mark, count);

      let other = this.#tryPartOf(owner, shape, again, search);

      // Nobody can be like that. Somebody new may be right by chance, or the part comes up with something else.
      if (other === null) {
        search = { ...ANYBODY, isNew: true };
        again = { ...task, salt };
        other = this.#tryPartOf(owner, shape, again, search);
      }

      made = other ?? this.#fillPartOf(owner, shape, task, ANYBODY);

      if (other === null) {
        break;
      }
    }

    // Each of its own parts may come here, too, so this one counts like any other try.
    if (!isEmpty(made.news) && budget.spend(WISH)) {
      this.#takeBack(mark, count);

      const wish = { ...search.wish, ...made.news };
      const firm = { wish, isNew: true, isFirm: true };

      made =
        this.#tryPartOf(owner, shape, again, firm) ??
        this.#fillPartOf(owner, shape, task, ANYBODY);
    }

    // The members of a union had their tries already.
    if (shape.is === "union" && !isWholeRight(shape, made.value)) {
      this.#blame(made.value, task);
    }

    return made.value;
  }

  /** `null` where nobody can be like that, and then nothing of it stays. */
  #tryPartOf(owner: Entity, shape: Shape, task: Task, search: Search) {
    const { ledger } = this.#place;
    const mark = ledger.mark();

    const made = catchDeadEnd(() =>
      this.#fillPartOf(owner, shape, task, search),
    );

    if (made instanceof DeadEnd) {
      ledger.undo(mark);

      return null;
    }

    return made;
  }

  /** Whoever a part belonged to goes away with it, and may still be in what is wished for. */
  #takeBack(mark: number, count: number) {
    const { ledger, frame } = this.#place;

    frame.lost = [...frame.lost, ...frame.needs.slice(count)];
    ledger.undo(mark);
  }

  /** What a part and its row can both have, where the part came up with something that the row cannot: a rating from 4 on, and one up to 5. */
  #findShared(owner: Entity, shape: Shape, name: string, task: Task) {
    const { ledger, budget, frame } = this.#place;

    for (let turn = 1; turn <= TRIES && budget.spend(); turn += 1) {
      const [field] = rotate(findFields(owner.shape, name), turn);
      const count = frame.needs.length;
      const mark = ledger.mark();

      const value =
        field === undefined
          ? undefined
          : catchDeadEnd(() =>
              this.#fill(field, {
                ...task,
                place: atField(task.place, name),
                over: undefined,
                base: null,
                salt: `${task.salt}shared ${turn}.`,
                turn: task.turn + turn,
                near: [],
                clues: [],
                sources: [],
                taken: NOTHING_TAKEN,
                link: null,
                known: null,
                isRoot: false,
              }),
            );

      this.#takeBack(mark, count);

      if (this.#judge.isRightIn(shape, name, value)) {
        return value;
      }
    }

    return undefined;
  }

  /** What an earlier version says of the same one. Nothing where it is somebody else by now, and only the id where a field that is named alike says who. */
  #getBefore(
    owner: Entity,
    shape: Shape,
    said: PlainObject,
    { base, bond }: { base: Base | null; bond: unknown },
  ): PlainObject {
    const old = isPlain(base?.value) ? base.value : {};
    const who = said.id ?? bond ?? old.id;

    const isWho =
      said.id !== undefined || this.#links.canStay(owner, shape, who, said);

    if (!isWho) {
      return {};
    }

    if (who === old.id) {
      return old;
    }

    return { id: who };
  }

  /** What somebody says of a part is true of the real one, too. `news` is what the part says and the real one does not. */
  #fillPartOf(owner: Entity, shape: Shape, task: Task, search: Search) {
    const { base, place } = task;
    const { origins } = this.#place;
    const over = isPlain(task.over) ? task.over : {};

    this.#situation.checkFields(shape, over, place);

    const { said, own } = this.#links.split(owner, shape, over);
    const bond = search.isNew ? undefined : this.#links.findBond(owner, task);
    const before = this.#getBefore(owner, shape, said, { base, bond });
    const id = said.id ?? before.id;

    const isThere = id !== undefined && this.#place.isTaken(owner, id);
    const isOld = before === base?.value;

    const linked = this.#links.link(owner, shape, {
      task,
      id,
      // Somebody who is not there yet is made from all that is known.
      said: isThere
        ? said
        : {
            ...this.#links.split(owner, owner.shape, before).said,
            ...said,
          },
      isWanted: task.over !== undefined,
      ...search,
    });

    const row = isPlain(linked.value) ? linked.value : {};
    const isWhole = shape.key === owner.shape.key;

    const isOfRow = (name: string) =>
      isWhole ||
      Object.hasOwn(row, name) ||
      findFields(owner.shape, name).length > 0;

    const isOwn = ([name]: [string, unknown]) =>
      !isOfRow(name) ||
      !linked.isKnown(name) ||
      !this.#judge.canHoldIn(shape, name, row[name]);

    const known = Object.entries(before);
    const kept = known.filter(isOwn);

    // Asked from the earlier version, because what was taken away since is in nothing that is said now.
    const isChanged = known.some(
      (entry) => !isOwn(entry) && !isPartOf(entry[1], row[entry[0]]),
    );

    if (isOld && isChanged) {
      this.#links.noteChange(place);
    }

    const value = this.#fillPart(shape, {
      ...task,
      over: own,
      base: {
        value: { ...row, ...Object.fromEntries(kept), id: linked.id },
        others: listOthers(shape, isWhole ? row : before),
        knows: (name) => {
          if (!isOfRow(name)) {
            return isOld;
          }

          return linked.isKnown(name) || base?.isFirm === true;
        },
        isFirm: true,
        isNew: linked.isNew,
        turn: 0,
      },
      known: null,
      // Whose it is is known now. A member of a union may look like a part of somebody else.
      link: owner,
      // Also alone it is no row, and its id is the one of somebody else.
      isRoot: false,
    });

    if (!isPlain(value)) {
      return { value, news: {} };
    }

    const others = Object.entries(value).filter(
      ([name, one]) =>
        isOfRow(name) &&
        linked.isKnown(name) &&
        (!isPartOf(one, row[name]) ||
          this.#links.isMoved(atField(place, name))),
    );

    const isLater = ([name, one]: [string, unknown]) =>
      isSame(toWho(one, origins), toWho(row[name], origins)) ||
      this.#links.isMoved(atField(place, name));

    // The row shows somebody who has changed since, or who cannot be there any more. It gets a new version, or it is being made and will be right by itself.
    const later = others.filter(isLater);

    // Before anything is told, because then it is known. Somebody who was there already, and was asked for by their id, is who they are.
    const news =
      isThere && (isOld || said.id !== undefined)
        ? []
        : this.#listNews(
            owner,
            shape,
            others.filter((one) => !isLater(one)),
            task,
          );

    const names = listObjects(shape).flatMap(({ fields }) =>
      fields.map(({ name }) => name),
    );

    origins.set(value, { entity: owner, id: linked.id, said: null });

    if (later.length > 0) {
      this.#links.renew(owner, linked.id, Object.fromEntries(later));
    }

    // That something is not there is said, too.
    for (const name of names) {
      if (isOfRow(name)) {
        linked.tell(name, value[name]);
      }
    }

    return { value, news: Object.fromEntries(news) };
  }

  /** What a row has to say, too, so that it can have this part. */
  #listNews(
    owner: Entity,
    shape: Shape,
    others: [string, unknown][],
    task: Task,
  ) {
    return others.flatMap<[string, unknown]>(([name, one]) => {
      if (this.#judge.canHoldIn(owner.shape, name, one)) {
        return [[name, one]];
      }

      const shared = this.#findShared(owner, shape, name, task);

      if (shared === undefined) {
        return [];
      }

      return [[name, shared]];
    });
  }

  /** Where nobody asked for something and nobody can make it, there is another way. */
  #orElse<Value>(run: () => Value, otherwise: () => Value) {
    const { ledger, budget } = this.#place;
    const mark = ledger.mark();
    const value = catchDeadEnd(run);

    if (!(value instanceof DeadEnd)) {
      return value;
    }

    if (!budget.spend()) {
      throw value;
    }

    ledger.undo(mark);

    return otherwise();
  }
}
