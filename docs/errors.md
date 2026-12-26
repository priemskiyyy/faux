---
description: "Every error that Faux throws, a sample of each, and what to do about it."
---

# Errors

Faux throws a `FauxError` for wrong use, and never gives something wrong instead. Its message says what to do. Its `code` is there to branch on, and never changes with the words.

A fake that could not be made leaves nothing behind in `made`. Of a `make.many` or a `make.every` either all are there, or none.

## `UNKNOWN_FIELD`

You said something of a field that is not there. TypeScript says so before, except for data that comes from somewhere else. An [open object](kinds.md#open-objects) takes any name.

```ts throws=UNKNOWN_FIELD
const given: object = JSON.parse('{ "custmer": { "name": "Ada" } }');

make(Order, given);
```

```text message
order has no field "custmer". There is id, customer, lines, total, note, status, receipt, refund.
```

## `NO_BRANCH`

Each field alone is right, and no state has them together.

```ts throws=NO_BRANCH
const given: object = { status: "OPEN", receipt: { number: "7" } };

make(Order, given);
```

```text message
No order has all of this together: {"status":"OPEN","receipt":{"number":"7"}}.
```

Say less: `{ status: "PAID" }` alone brings the receipt.

## `REFUSED`

The schema does not take what came out. Most of the time you said something that it does not allow:

```ts throws=REFUSED
make(Order, { lines: [] });
```

```text message
This order is not one its schema takes: lines: Too small: expected array to have >=1 items
```

Otherwise there is a rule over several fields, a `refine`, that no try has met. Then say how one follows from the others: see [rules](kinds.md#rules-in-code).

## `NO_VALUE`

Nobody can guess this one. [The whole list](kinds.md#what-nobody-can-guess) is short.

```ts throws=NO_VALUE
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

class Money {
  constructor(public cents: number) {}
}

const Fee = z.instanceof(Money);
const Invoice = z.object({ id: z.string(), fee: Fee });

const faux = new Faux({ read: zod(), from: { Invoice, Fee } });

faux.scene().make(Invoice);
```

```text message
Nobody knows a value for invoice.fee. Say what a good one is with `about(Fee, { value })`, or in `values`.
```

Say it once, and it is right everywhere: `about(Fee, { value: ({ number }) => new Money(number(1, 9) * 100) })`.

## `UNKNOWN_SCHEMA`

No reader in `read` knows this schema. Schemas of Zod 3, also those from `zod/v3`, are not read.

```ts throws=UNKNOWN_SCHEMA
import { Schema } from "effect";

make(Schema.Struct({ id: Schema.String }));
```

```text message
No reader knows this schema. Give one that does in `read`: `zod()` reads Zod 4, also from `zod/mini`, and `effect()` reads Effect 4.
```

## `NO_ID_LEFT`

A scene never has the same id twice, and here every id that the schema allows is taken.

```ts throws=NO_ID_LEFT
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Color = z.object({ id: z.enum(["RED", "BLUE"]) });

const { make } = new Faux({ read: zod(), from: { Color } }).scene();

make.many(Color, 3);
```

```text message
Every id that color can have is taken. Say which one you mean, with `{ id }`.
```

## `NOTHING_TO_PICK`

`pick` was given an empty list, often because nobody was made yet.

```ts throws=NOTHING_TO_PICK
const people = made(User);

make(Document, (_, { pick }) => ({ author: { id: pick(people).id } }));
```

```text message
`pick` was given an empty list. Make some first.
```
