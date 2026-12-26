const WRAPPED = "proof/src/wrapped.test.ts";
const HOLDERS = "proof/src/holders.test.ts";
const OPEN = "proof/src/open.test.ts";
const LATER = "proof/src/later.test.ts";
const ZOD = "packages/adapters/zod/src";
const EFFECT = "packages/adapters/effect/src";

const internal = (file) => `packages/core/src/utils/internal/${file}.ts`;
const zod = (file) => `${ZOD}/utils/internal/${file}.ts`;
const effect = (file) => `${EFFECT}/utils/internal/${file}.ts`;

/** For sets, maps, options and classes, which are plain things inside, and for open objects. */
export const wraps = [
  {
    why: "a set is asked for the same thing twice",
    file: internal("Filler"),
    before: "if (!isAgain) {",
    after: "if (items.length >= 0) {",
    tests: [HOLDERS],
  },
  {
    why: "the same book is in a set twice",
    file: internal("Filler"),
    before: "isSame(toKey(shape, one), toKey(shape, next)),",
    after: "toKey(shape, one) === toKey(shape, next),",
    tests: [HOLDERS],
  },
  {
    why: "a set that is given by hand is another one",
    file: internal("Filler"),
    before: "if (canStay(over, value)) {",
    after: "if (value === null) {",
    tests: [WRAPPED],
  },
  {
    why: "a function is shown a plain list for a set",
    file: internal("Filler"),
    before: "close(entity.shape, shown),",
    after: "shown,",
    tests: [WRAPPED],
  },
  {
    why: "a rule sees a plain list for a set",
    file: internal("isMet"),
    before: "shape.fits(close(shape, value))",
    after: "shape.fits(value)",
    tests: [WRAPPED],
  },
  {
    why: "a plain pair is taken for a real one",
    file: internal("open"),
    before: "if (WRAPS.has(value) || isWritten(shapes, value)) {",
    after: "if (isWritten(shapes, value)) {",
    tests: [WRAPPED],
  },
  {
    why: "a set that somebody changed is as it was before",
    file: internal("open"),
    before: "if (!isSame(known, plain)) {",
    after: "if (plain === null) {",
    tests: [WRAPPED],
  },
  {
    why: "a changed copy is no instance of its class any more",
    file: internal("keepWrap"),
    before: "WRAPS.set(copy, shape);",
    after: "",
    tests: [WRAPPED],
  },
  {
    why: "a key is the id of somebody else",
    file: internal("findOwnerOfKey"),
    before: "if (value === undefined || !isById(shape)) {",
    after: "if (value === undefined) {",
    tests: [HOLDERS],
  },
  {
    why: "what is in an option has a place of its own",
    file: internal("isOneThing"),
    before: "return most === 1 || each !== undefined;",
    after: "return most === null && each !== undefined;",
    tests: ["proof/src/packages/links.property.test.ts", WRAPPED],
  },
  {
    why: "an order takes back what was said of its customer",
    file: internal("Filler"),
    before: "|| this.#links.canStay(owner, shape, who, said);",
    after: "|| true;",
    tests: [LATER],
  },
  {
    why: "nobody asks whether the part can say that",
    file: internal("Links"),
    before: "return isHeld && isMeeting(Object.fromEntries(known), needs);",
    after: "return isMeeting(Object.fromEntries(known), needs);",
    tests: [LATER],
  },
  {
    why: "nobody asks whether the part needs something else",
    file: internal("Links"),
    before: "return isHeld && isMeeting(Object.fromEntries(known), needs);",
    after: "return isHeld;",
    tests: [LATER],
  },
  {
    why: "a part of an open row shows all that the row has",
    file: internal("Filler"),
    before: "others: listOthers(shape, isWhole ? row : before),",
    after: "others: listOthers(shape, row),",
    tests: [OPEN],
  },
  {
    why: "a whole row in another one lacks what was said besides its fields",
    file: internal("Filler"),
    before: "others: listOthers(shape, isWhole ? row : before),",
    after: "others: listOthers(shape, before),",
    tests: [OPEN],
  },
  {
    why: "an open object keeps the fields of the state before",
    file: internal("Filler"),
    before: "return { others: listOthers(shape, base.value), ...base };",
    after: "return base;",
    tests: [OPEN],
  },
  {
    why: "a rule loses what was said besides the fields",
    file: internal("restore"),
    before: "...Object.keys(last),",
    after: "",
    tests: [OPEN],
  },
  {
    why: "nobody looks for a set besides the fields",
    file: internal("holdsWrap"),
    before: "return [...fields, shape.rest()];",
    after: "return fields;",
    tests: [OPEN],
  },
  {
    why: "a loose object of Zod is closed",
    file: zod("ShapeReader"),
    before: "...(isClosed ? {} : { rest: () => this.read(catchall) }),",
    after: "",
    tests: [OPEN],
  },
  {
    why: "a strict object of Zod is open",
    file: zod("ShapeReader"),
    before: "...(isClosed ? {} : { rest: () => this.read(catchall) }),",
    after:
      "...(catchall === undefined ? {} : { rest: () => this.read(catchall) }),",
    tests: [OPEN],
  },
  {
    why: "an open struct of Effect is closed",
    file: effect("ShapeReader"),
    before: "...(indexSignatures.length === 0 ? {} : { rest: readRest }),",
    after: "",
    tests: [OPEN],
  },
  {
    why: "the names of a record of Zod are texts, where they have to be numbers",
    file: zod("createRecord"),
    before: "isNumber ? Number.parseFloat(name) : name,",
    after: "name,",
    tests: [ZOD, WRAPPED],
  },
  {
    why: "an empty option of Effect holds nothing at all",
    file: effect("NONE"),
    before: "return [];",
    after: "return null;",
    tests: [EFFECT],
  },
  {
    why: "a class of Effect is made without its own getters",
    file: effect("createClass"),
    before: "const instance: unknown = Reflect.construct(schema, [fields]);",
    after: "const instance: unknown = { ...fields };",
    tests: [WRAPPED],
  },
];
