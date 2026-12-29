import type { Entity } from "src/types/internal/Entity";
import type { Heard } from "src/types/internal/Heard";
import type { Linked } from "src/types/internal/Linked";
import type { LinkOptions } from "src/types/internal/LinkOptions";
import type { ListShape } from "src/types/internal/ListShape";
import type { Needs } from "src/types/internal/Needs";
import type { Place } from "src/types/internal/Place";
import type { PlainObject } from "src/types/internal/PlainObject";
import type { Task } from "src/types/internal/Task";
import type { Workplace } from "src/types/internal/Workplace";
import type { Shape } from "src/types/Shape";
import { canBeNobody } from "src/utils/internal/canBeNobody";
import { findFields } from "src/utils/internal/findFields";
import { findOwnerOfKey } from "src/utils/internal/findOwnerOfKey";
import { findTaken } from "src/utils/internal/findTaken";
import { getField } from "src/utils/internal/getField";
import { getLastName } from "src/utils/internal/getLastName";
import { isById } from "src/utils/internal/isById";
import { isIdentity } from "src/utils/internal/isIdentity";
import { isIdShape } from "src/utils/internal/isIdShape";
import { isMeeting } from "src/utils/internal/isMeeting";
import { isOneThing } from "src/utils/internal/isOneThing";
import { isPlain } from "src/utils/internal/isPlain";
import { isPossible } from "src/utils/internal/isPossible";
import { isSame } from "src/utils/internal/isSame";
import type { Judge } from "src/utils/internal/Judge";
import { listInside } from "src/utils/internal/listInside";
import { narrowNeeds } from "src/utils/internal/narrowNeeds";
import { PATIENCE } from "src/utils/internal/PATIENCE";
import { toBond } from "src/utils/internal/toBond";

type Wish = {
  task: Task;
  id: unknown;
  said: PlainObject;
  /** Somebody asked for one here. */
  isWanted: boolean;
  /** Whether it has to be somebody new. */
  isNew: boolean;
  /** What the part itself needs its row to say, as an example. */
  wish: PlainObject;
  /** Whether that is true of the row even where something else would be worked out. */
  isFirm: boolean;
};

const isApart = ({ turn, canPart }: Task) =>
  canPart && turn >= PATIENCE && turn % 2 === 1;

const isTogether = ({ turn }: Task) => turn >= PATIENCE && turn % 4 === 2;

/** A set has the ids of somebody, or those themselves. Where it has enough, nobody comes only to be one more. */
const listTakenIds = ({ taken: { items, isShort } }: Task) => {
  if (!isShort) {
    return [];
  }

  return items.map((one) => {
    if (isPlain(one)) {
      return one["id"];
    }

    return one;
  });
};

/** Knows whom a fake belongs to, and brings them. */
export class Links {
  #place: Workplace;
  #judge: Judge;
  /** All fields of one fake that belong to a customer belong to the same one. */
  #linked = new Map<Entity, Map<string, unknown>>();
  /** `customerId` and `customer` next to each other are the same one, whoever else is in this fake. */
  #bonds = new Map<Entity, Map<string, unknown>>();
  /** Where somebody else is now than in the earlier version, or in the row that this is a part of, or where they are not like that any more. */
  #moved: string[] = [];
  /** How often somebody else came only so that two are not the same. */
  #parted = 0;

  constructor(place: Workplace, judge: Judge) {
    this.#place = place;
    this.#judge = judge;
  }

  getParted() {
    return this.#parted;
  }

  findOwner(shape: Shape, { place, link, isRoot }: Task) {
    if (link !== null) {
      if (isIdShape(shape)) {
        return link;
      }

      return null;
    }

    const { view, frame } = this.#place;

    // A customer belongs to nobody, and a part of one is a part of a real one, also alone.
    if (isRoot && !isIdShape(shape) && !view.isPart(frame.entity.shape)) {
      return null;
    }

    return view.findOwner(shape, getLastName(place));
  }

  /** The link of the first one in a pair, where only the one beside it says whose it is. */
  findOwnerOfKey(shape: ListShape, { place, link }: Task) {
    return link ?? findOwnerOfKey(this.#place.view, shape, getLastName(place));
  }

  /** Whether this would lead to somebody who cannot be there yet. */
  isClosed(shape: Shape, task: Task): boolean {
    const { place, link } = task;

    if (shape.is === "literal") {
      return false;
    }

    const { view, isOpen } = this.#place;
    const name = getLastName(place);
    const owner = link ?? view.findOwner(shape, name);

    if (owner !== null) {
      return !isOpen(owner);
    }

    if (view.isUnclear(shape, name)) {
      return true;
    }

    const unnamed = view.findUnnamed(shape);

    if (unnamed !== null) {
      return !isOpen(unnamed);
    }

    if (shape.is === "union") {
      const possible = shape.of.filter(isPossible);

      return (
        possible.length > 0 && possible.every((one) => this.isClosed(one, task))
      );
    }

    // A list can do without, but an option with something in it cannot.
    if (shape.is !== "list" || !isOneThing(shape) || shape.least === 0) {
      return false;
    }

    const holder = this.findOwnerOfKey(shape, task);

    if (holder !== null) {
      return !isOpen(holder);
    }

    const parts = [...(shape.each ?? []), shape.of];

    // A key that goes by who stands there leads to nobody else.
    return parts
      .slice(isById(shape) ? 1 : 0)
      .some((one) => this.isClosed(one, task));
  }

  /** What was said of a part is said of the row behind it, wherever the row has such a field. The rest is about the part alone. */
  split(owner: Entity, shape: Shape, over: PlainObject) {
    const { origins, ledger } = this.#place;
    const origin = origins.get(over);

    // One that was made is itself, and says nothing new.
    const isMade =
      origin?.entity === owner && ledger.find(owner, origin.id) !== null;

    const said = new Map<string, unknown>();
    const own = new Map<string, unknown>();

    for (const [name, value] of Object.entries(over)) {
      const isInPart = findTaken(shape, name).length > 0;

      // The part and the row may call two different things the same, also where the row is open.
      const isOfRow =
        findFields(shape, name).length > 0
          ? findFields(owner.shape, name).length > 0 &&
            this.#judge.canHoldIn(owner.shape, name, value)
          : findTaken(owner.shape, name).length > 0;

      const isNews = !isMade || name === "id";
      const isOwn = !isMade || !isOfRow;

      if (isOfRow && isNews) {
        said.set(name, value);
      }

      if (isInPart && isOwn) {
        own.set(name, value);
      }
    }

    const toPlain = (some: Map<string, unknown>): PlainObject =>
      Object.fromEntries(some);

    return { said: toPlain(said), own: toPlain(own) };
  }

  /** Whoever a field that is named alike belongs to. A rule may ask for two that are not the same, so some tries do without. */
  findBond(owner: Entity, task: Task) {
    return this.#readBond(owner, task) ?? undefined;
  }

  /** Whether somebody stands in a field that is named alike. `null` where nobody knows yet. */
  isSomebody(shape: Shape, task: Task) {
    const said = this.#listOwners(shape, task).flatMap((owner) => {
      const id = this.#readBond(owner, task);

      if (id === undefined) {
        return [];
      }

      return [id];
    });

    if (said.length === 0) {
      return null;
    }

    return said.some((id) => id !== null);
  }

  /** Those of a union that lead to whoever stands in a field that is named alike, or to nobody where nobody stands there. All of them where there is nothing to follow. */
  listAlike(members: Shape[], task: Task) {
    const said = members.map((one) => this.isSomebody(one, task));

    const alike = members.filter((one, at) => {
      if (said.includes(true)) {
        return said[at] === true;
      }

      return said[at] === null || canBeNobody(one);
    });

    if (alike.length === 0 || said.every((one) => one === null)) {
      return members;
    }

    return alike;
  }

  /** From now on nobody stands in a field that is named alike. */
  rememberNobody(shape: Shape, task: Task) {
    for (const owner of this.#listOwners(shape, task)) {
      this.#note(this.#bonds, owner, { key: toBond(task.place), id: null });
    }
  }

  #readBond(owner: Entity, task: Task) {
    if (isApart(task)) {
      return undefined;
    }

    return this.#bonds.get(owner)?.get(toBond(task.place));
  }

  /** Whoever may stand here. */
  #listOwners(shape: Shape, task: Task): Entity[] {
    if (shape.is === "literal") {
      return [];
    }

    const inside = listInside(shape);

    if (inside.length > 0) {
      return inside.flatMap((one) => this.#listOwners(one, task));
    }

    const { place, link } = task;
    const owner = link ?? this.#place.view.findOwner(shape, getLastName(place));

    if (owner === null) {
      return [];
    }

    return [owner];
  }

  /** Whether somebody is there now who was not, or not like that, here or further inside. */
  isMoved({ path }: Place) {
    return this.#moved.some(
      (one) => one === path || one.startsWith(`${path}.`),
    );
  }

  #noteMove({ base, place }: Task, id: unknown) {
    const old = isPlain(base?.value) ? base.value.id : base?.value;

    if (!isIdentity(old) || old === id) {
      return;
    }

    this.noteChange(place);
  }

  /** Whoever stands here is not what an earlier version, or the row around it, says of them. */
  noteChange({ path }: Place) {
    this.#moved.push(path);
    this.#place.ledger.onUndo(() => this.#moved.pop());
  }

  /** Whether an earlier version can still belong to this one. Since then, somebody may have said something of them that a part like this cannot say, and what is said by hand stays. */
  canStay(owner: Entity, shape: Shape, id: unknown, said: PlainObject) {
    const known = this.#listSaid(owner, id).filter(
      ([name]) => !Object.hasOwn(said, name),
    );

    const needs = narrowNeeds(this.#place.view.getNeeds(owner, shape), (name) =>
      known.some(([one]) => one === name),
    );

    const isHeld = known.every(
      ([name, one]) =>
        findFields(shape, name).length === 0 ||
        this.#judge.canHoldIn(shape, name, one),
    );

    return isHeld && isMeeting(Object.fromEntries(known), needs);
  }

  /** What somebody said by hand of one who is there, and all that is known of one who is being made. */
  #listSaid(owner: Entity, id: unknown): [string, unknown][] {
    const { ledger, findOpen } = this.#place;
    const frame = findOpen(owner, id);

    if (frame !== null && frame.last === null) {
      return [...frame.fields];
    }

    const row = frame?.last ?? ledger.find(owner, id);

    if (row === null) {
      return [];
    }

    return [...row.said].map((name) => [name, getField(row.value, name)]);
  }

  link(owner: Entity, shape: Shape, { id, said, wish, task, ...rest }: Wish) {
    const { view, ledger } = this.#place;
    const needs = view.getNeeds(owner, shape);
    const isAnyone = id === undefined && Object.keys(said).length === 0;
    const before = this.#isMet(owner, id) ? ledger.find(owner, id) : null;

    const isRight = (row: unknown) =>
      Object.keys(wish).every((name) => {
        const value = getField(row, name);

        return value !== undefined && this.#judge.isRightIn(shape, name, value);
      });

    const heard = this.#hear(owner, id, { said });

    const isAnother = this.#isAnother(owner, task);
    const isNew = rest.isNew || isAnother;

    if (isAnother) {
      this.#parted += 1;
    }

    const linked = this.#place.link(owner, {
      id:
        isAnyone && !isNew
          ? this.#findKnown(owner, task, { needs, wish, isRight })
          : id,
      said: heard.said,
      wish: { ...heard.wish, ...wish },
      needs,
      isRight,
      isWanted: rest.isWanted || isNew,
      isFirm: rest.isFirm,
      taken: listTakenIds(task),
      salt: task.salt,
    });

    this.remember(owner, task, linked.id);
    this.#noteMove(task, linked.id);

    if (before !== null && !isSame(before.value, linked.value)) {
      this.#change(owner, linked, needs);
    }

    return linked;
  }

  #isMet(owner: Entity, id: unknown) {
    return this.#place.frame.needs.some(
      (need) => need.entity === owner && need.id === id,
    );
  }

  /** Somebody who has another place here is not like that any more, so everything is filled again, and this time it is known what the later place needs. */
  #change(owner: Entity, { id, value }: Linked, needs: Needs) {
    const { frame } = this.#place;

    const names = needs.flatMap(({ values, refused }) => [
      ...values.keys(),
      ...refused.keys(),
    ]);

    // Only a card has the last four digits, and a payment in cash is not said to have none.
    const wish = names.flatMap<[string, unknown]>((name) => {
      const one = getField(value, name);

      if (one === undefined) {
        return [];
      }

      return [[name, one]];
    });

    frame.isTorn = true;
    this.#hear(owner, id, { wish: Object.fromEntries(wish) });
  }

  /** The same id in two places is the same one, so what is said in one of them is true in the other one, too. */
  #hear(owner: Entity, id: unknown, news: Partial<Heard>): Heard {
    const { frame } = this.#place;
    const all = frame.heard.get(owner) ?? new Map<unknown, Heard>();
    const before = all.get(id) ?? { said: {}, wish: {} };

    const heard = {
      said: { ...before.said, ...news.said },
      wish: news.wish ?? before.wish,
    };

    if (isIdentity(id)) {
      frame.heard.set(owner, all.set(id, heard));
    }

    return heard;
  }

  #findKnown(
    owner: Entity,
    task: Task,
    options: Pick<LinkOptions, "needs" | "wish" | "isRight">,
  ) {
    const { getShared, isFitting } = this.#place;

    const id =
      this.findBond(owner, task) ??
      this.#linked.get(owner)?.get(this.#getSpot(task)) ??
      getShared(owner);

    if (listTakenIds(task).includes(id) || !isFitting(owner, id, options)) {
      return undefined;
    }

    return id;
  }

  /** Where "from is not to", only one of the two can be the one that everything belongs to. */
  #isAnother(owner: Entity, task: Task) {
    const linked = this.#linked.get(owner);

    if (linked === undefined || !isApart(task)) {
      return false;
    }

    const ids = [...linked.values()];
    const shared = this.#place.getShared(owner);

    // The place that is left for the shared one. In the other one somebody was said by hand.
    if (shared !== undefined && !ids.includes(shared)) {
      return false;
    }

    return ids.length > 0 && !linked.has(this.#getSpot(task));
  }

  /** A new version of somebody who shows others as they were before. */
  renew(owner: Entity, id: unknown, wish: PlainObject) {
    this.#place.link(owner, {
      id,
      said: {},
      wish,
      needs: [],
      // As they are, they show too much or too little, although all that is wished for may be in them.
      isRight: () => false,
      isWanted: true,
      isFirm: false,
      taken: [],
      salt: "",
    });
  }

  /** From now on this fake belongs to that one, and needs it to be there first. */
  remember(owner: Entity, task: Task, id: unknown) {
    const { ledger, frame } = this.#place;

    if (!isIdentity(id)) {
      return;
    }

    if (this.#place.isLost(owner, id)) {
      this.#place.link(owner, {
        id,
        said: {},
        wish: {},
        needs: [],
        isRight: () => true,
        isWanted: true,
        isFirm: false,
        taken: [],
        salt: task.salt,
      });
    }

    frame.needs.push({ entity: owner, id });
    ledger.onUndo(() => frame.needs.pop());

    this.#note(this.#bonds, owner, { key: toBond(task.place), id });
    this.#note(this.#linked, owner, { key: this.#getSpot(task), id });
  }

  /** The first one counts, until it is taken back. */
  #note(
    all: Map<Entity, Map<string, unknown>>,
    owner: Entity,
    { key, id }: { key: string; id: unknown },
  ) {
    const some = all.get(owner) ?? new Map<string, unknown>();

    if (some.has(key)) {
      return;
    }

    all.set(owner, some.set(key, id));
    this.#place.ledger.onUndo(() => some.delete(key));
  }

  /** Each place in a list has a customer of its own. After some tries so has every field, for a rule such as "from is not to". On others, the first one in a list is who is outside of it, too, for a rule such as "the owner is one of the members". */
  #getSpot(task: Task) {
    const { spots, path } = task.place;

    if (isTogether(task) && spots.at(-1) === 0) {
      return spots.slice(0, -1).join(".");
    }

    const spot = spots.join(".");

    if (isApart(task)) {
      return `${spot}/${path}`;
    }

    return spot;
  }
}
