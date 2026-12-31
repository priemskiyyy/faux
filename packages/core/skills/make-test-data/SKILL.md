---
name: make-test-data
description: "Use when a test, a seed, a story or a mock needs data and the project has `@priemskiyyy/faux`: before writing an object by hand, when an id in a fake leads nowhere, when a `FauxError` is thrown, and when a new schema needs a word from you. Not for code that ships."
metadata:
  purpose: "Teach how to ask Faux for data and to say only what the test is about, so that a new field in a schema breaks no test, and every id leads to somebody."
  type: core
  library: "@priemskiyyy/faux"
  library_version: "0.1.3"
sources:
  - priemskiyyy/faux:docs/make.md
  - priemskiyyy/faux:docs/links.md
  - priemskiyyy/faux:docs/errors.md
requires: []
---

**Never write test data by hand. Ask Faux, and say only what the test is about.**

## Rules

- Take a new scene for each test. Two scenes never know of each other.
- Name in the test only what the test asserts. If it passes without a field, leave that field out.
- An order needs a customer? Say nothing, it is made. Read it with `made(Customer)`.
- Never copy a made value such as `"order-1"` into an assertion. Compare with `order.id`.
- Write no function around `make`. A variant is a constant.
- Something that all tests of the package need to know belongs into `about`, next to `new Faux`, and never into a test.
- Never cast. When something does not compile, the last line of the error names what is right.
- Never import Faux in code that ships.

## The setup is there already

Look for `new Faux(` in the project, and import that one. There is one for a package. Only if there is none, write it next to the tests:

```ts
// src/faux.ts
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

export const faux = new Faux({ read: zod(), from: schemas });
```

`make(Order)` says what to make. `from` says what else exists: only with it does an id lead to somebody.

## What to write

```ts
import { faux } from "src/faux";

const { make, share, made } = faux.scene();

const open = make(Order, { status: "OPEN" }); // one, and the rest is filled in
const paid = make(Order, open, { status: "PAID" }); // the same one, a moment later
const orders = make.many(Order, 20); // several, each with a customer of its own
const { REFUNDED } = make.every(Order, "status"); // one for each status, with its type

make.smallest(Order); // the shortest lists and texts, nothing optional
make.largest(Order); // the longest ones, everything optional
make.broken(Order); // for each field, one that is wrong in that field only

share(Workspace, { name: "Acme" }); // from now on, all belong to this one
made(Customer); // everybody who was made, also those that others needed

const expensive = { lines: [{ price: 500 }] }; // a variant
make(Order, expensive, { status: "PAID" });
```

- A status in a variant is `status: "PAID" as const`, or TypeScript forgets which one it was.
- `made(Order)` has the newest version of each. A constant from before still shows the old one.
- `customerId` and `customer` next to each other move together, so say only one of them.
- `undefined` leaves out a field that is optional.
- With Effect, give the real thing: `Option.some(id)`, `Chunk.make("a")`, `DateTime.makeUnsafe("2030-01-01")`. Of a class, a few fields are enough. `make.broken` is empty for a class, because there is no wrong instance.

A whole test:

```ts
import { faux } from "src/faux";
import { expect, test } from "vitest";

const count = (lines: { count: number }[]) =>
  lines.reduce((sum, line) => sum + line.count, 0);

test("counts what is in an order", () => {
  const { make } = faux.scene();
  const { lines } = make(Order, { lines: [{ count: 2 }, { count: 3 }] });

  expect(count(lines)).toBe(5);
});
```

## Common mistakes

### HIGH An object by hand

Wrong: `const order = { id: "1", status: "PAID", customer: { … }, … }`. It breaks with the next field, and its customer does not exist.

Correct: `make(Order, { status: "PAID" })`.

### HIGH The type of one state

Wrong: `make(Order).receipt`, or a type assertion. It is an order of any status, so this does not compile.

Correct: say which one it is, and its type follows.

```ts
make(Order, { status: "PAID" }).receipt.number;
make.every(Order, "status").PAID.receipt.number; // where you need all of them
```

### HIGH An id leads nowhere

Do not write the id by hand. Ask why:

```ts
faux.explain(Note)[0]?.because; // => "a plain text. Say whose id it is with about"
```

Best, share the id schema: `customerId: CustomerId`. If you may not change the schemas, add `about(Note, { links: { customerId: Customer } })` to the setup.

### MEDIUM Spreading an earlier one

Wrong. It says everything about the order, also what only the earlier state had:

```ts throws=NO_BRANCH
const paid = make(Order, { status: "PAID" });

make(Order, { ...paid, status: "REFUNDED" });
```

Correct:

```ts
const paid = make(Order, { status: "PAID" });
const refunded = make(Order, paid, { status: "REFUNDED" });

"receipt" in refunded; // => false
made(Order); // => [refunded]
```

### MEDIUM The total does not fit the lines

A schema does not say that. Add it to the setup once: `about(Order, { fields: { total: ({ lines }) => sum(lines) } })`.

## When it throws

| `code`            | Do                                                                          |
| ----------------- | --------------------------------------------------------------------------- |
| `UNKNOWN_FIELD`   | take one of the fields that the message names                               |
| `NO_BRANCH`       | say less: the state alone brings what belongs to it                         |
| `REFUSED`         | what you said is not allowed, or a rule in code needs a good value: `about` |
| `NO_VALUE`        | add the `about(…, { value })` that the message shows to the setup           |
| `UNKNOWN_SCHEMA`  | the reader of that library is missing in `read`                             |
| `NO_ID_LEFT`      | the schema has fewer ids than you ask for: make fewer, or say which one     |
| `NOTHING_TO_PICK` | make some first                                                             |
