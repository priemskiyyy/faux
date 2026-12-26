import type { Attempt } from "src/types/internal/Attempt";
import type { Shape } from "src/types/Shape";
import { createNumber } from "src/utils/internal/createNumber";
import { DeadEnd } from "src/utils/internal/DeadEnd";
import { isIdShape } from "src/utils/internal/isIdShape";
import { listLiterals } from "src/utils/internal/listLiterals";

/** How many ids are tried before Faux says that none is left. */
const TRIES = 100;
/** Where a text is no id for so many in a row, it is none for the next ones either: nobody reads a nanoid. */
const HOPELESS = 3;
/** So that the ids of a later turn are not those of the next fake. */
const TURNS = 100_000;

type Options = {
  shape: Shape;
  attempt: Attempt;
  /** What `about` says that a good one looks like. */
  ask: (index: number) => unknown;
  isTaken: (id: unknown) => boolean;
};

/** What an id could be, best first. Each list is one id and what it is called when that is not possible. */
const listChoices = function* ({
  shape,
  attempt,
  ask,
  isHopeless,
}: Options & { isHopeless: () => boolean }): Generator<Iterable<unknown>> {
  const { entity, index, seed } = attempt;

  if (shape.is === "literal") {
    yield [shape.value];
  }

  if (shape.is === "union") {
    const ids = listLiterals(shape) ?? [];
    const first = (index - 1) % Math.max(1, ids.length);

    for (const id of [...ids.slice(first), ...ids.slice(0, first)]) {
      yield [id];
    }
  }

  if (shape.is !== "value") {
    return;
  }

  const turns = Array.from({ length: TRIES }, (_, at) => attempt.turn + at);

  for (const [at, turn] of turns.entries()) {
    if (shape.type === "string" && isHopeless()) {
      break;
    }

    const count = index + attempt.turn * TURNS + at;
    const number = createNumber(`${seed}/id/${turn}`);

    yield [ask(count)];

    if (shape.type === "number") {
      yield [count];
    }

    yield shape.readable({
      name: "id",
      owner: entity.name,
      index: count,
      number,
    });
  }

  for (const turn of turns) {
    yield [shape.make(`${seed}/id/${turn}`)];
  }
};

/** The id of the fake itself. It says what it is, `order-1`, and no two in a scene are the same. */
export const createId = (options: Options): unknown => {
  const { shape, attempt, isTaken } = options;

  // An id that may be null is no id then.
  if (shape.is === "union" && !isIdShape(shape)) {
    const inner = shape.of.find(isIdShape);

    if (inner === undefined) {
      return undefined;
    }

    return createId({ ...options, shape: inner });
  }

  const isPossible = (id: unknown) => {
    if (id === undefined || id === "") {
      return false;
    }

    return shape.is !== "value" || shape.fits(id);
  };

  let hasMet = false;
  let misses = 0;

  for (const choice of listChoices({
    ...options,
    isHopeless: () => misses >= HOPELESS,
  })) {
    const [id] = [...choice].filter(isPossible).slice(0, 1);

    // Where it is taken, the next number is better than another way to write this one.
    if (id !== undefined && !isTaken(id)) {
      return id;
    }

    hasMet = hasMet || id !== undefined;
    misses = id === undefined ? misses + 1 : 0;
  }

  // None is taken, and none is possible. So it is a value like any other, and whoever fills it knows what to say.
  if (!hasMet) {
    return undefined;
  }

  throw new DeadEnd({
    code: "NO_ID_LEFT",
    message: `Every id that ${attempt.entity.name} can have is taken. Say which one you mean, with \`{ id }\`.`,
  });
};
