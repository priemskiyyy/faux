---
description: "All that make, share and made can do: many, every state, the limits, wrong ones, and the same one a moment later."
---

# Make

All samples start with a new scene: `const { make, share, made } = faux.scene()`.

## Say what the test is about

As deep as you like, and typed. The rest is filled in.

```ts
const order = make(Order, {
  status: "PAID",
  lines: [{ price: 5 }, {}],
});

order.lines.length; // => 2
order.lines[0]?.price; // => 5
```

- **A list says how many there are.** `{}` is one that you say nothing about.
- **What you say chooses the branch.** Only a paid order has a receipt, so it is there, and TypeScript knows that: `order.receipt.number` compiles.
- **What you say of somebody is true of the real one**, too:

```ts
make(Order, { customer: { name: "Ada" } });

made(Customer)[0]?.name; // => "Ada"
```

- **`undefined` leaves a field out**, where the schema allows that: `make(Order, { note: undefined })`.

A status or a field that is not there does not compile, and the message names those that are:

```ts expect-error=TS2769
make(Order, { status: "LOST" });
```

```text message
Type '"LOST"' is not assignable to type '"OPEN" | "PAID" | "REFUNDED" | undefined'.
```

## Variants

A variant is a constant. Several are applied one after the other, and the last one wins.

```ts
const expensive = { lines: [{ price: 500 }] };

const order = make(Order, expensive, { status: "PAID" });

order.lines[0]?.price; // => 500
order.status; // => "PAID"
```

A state in a constant needs `as const`, right behind it. Otherwise TypeScript only remembers that there was some text:

```ts
const paid = { status: "PAID" as const, lines: [{ price: 500 }] };

make(Order, paid).receipt.number; // => "number 1"
```

## Decide with what was made

A function comes last, and is given what was made.

```ts
const order = make(Order, ({ customer }) => ({
  note: `for ${customer.name}`,
}));

order.note; // => `for ${order.customer.name}`
```

With `make.many` it is called once for each. Its second argument is there to decide with: `index` is 1 for the first of its kind, `pick` takes one out of a list, and `number` gives a whole number between two. The same seed gives the same answers.

```ts
const levels = make.many(Review, 3, (_, { index }) => ({ stars: index }));

levels.map(({ stars }) => stars); // => [1, 2, 3]
```

## Many

```ts
const orders = make.many(Order, 20);

orders.length; // => 20
made(Customer).length; // => 20
```

Each order has a customer of its own. If they should belong to a few, make those first and pick:

```ts
const people = make.many(User, 3);

const documents = make.many(Document, 20, (_, { pick }) => ({
  author: { id: pick(people).id },
}));

documents.length; // => 20
made(User).length; // => 3
```

## All belong to one

```ts
const acme = share(Workspace, { name: "Acme" });
const document = make(Document);

document.workspace.id === acme.id; // => true
made(User)[0]?.workspace.id === acme.id; // => true
made(Workspace).length; // => 1
```

Everything means everything. Where a rule wants two different ones, such as a transfer from one account to another, make a second one and say it:

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const AccountId = z.string();
const Account = z.object({ id: AccountId });

const Transfer = z
  .object({ id: z.string(), from: AccountId, to: AccountId })
  .refine(({ from, to }) => from !== to);

const faux = new Faux({ read: zod(), from: { AccountId, Account, Transfer } });
const { make, share } = faux.scene();

const mine = share(Account);
const other = make(Account);

make(Transfer, { to: other.id }).from === mine.id; // => true
```

## The same one, a moment later

Give the earlier one back, and say what changed. It keeps its id, so it is the same order, and only its newest version is in `made`.

```ts
const open = make(Order, { status: "OPEN" });
const paid = make(Order, open, { status: "PAID" });
const refunded = make(Order, paid, { status: "REFUNDED" });

paid.id === open.id; // => true
"receipt" in refunded; // => false
made(Order); // => [refunded]
```

What the earlier one had and the new state does not know is left out: the receipt goes, and the refund comes.

What was made before stays as it is, also in `made`. An order still shows the old name of its customer, until you use the order again:

```ts
const order = make(Order);

make(Customer, order.customer, { name: "Bob" });

order.customer.name === "Bob"; // => false
make(Order, order).customer.name; // => "Bob"
```

An id and the part next to it move together where they are named alike, so one of them is enough:

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const PersonId = z.string();
const Person = z.object({ id: PersonId, name: z.string() });

const Parcel = z.object({
  id: z.string(),
  senderId: PersonId,
  personId: PersonId.nullable(),
  person: Person.nullable(),
});

const faux = new Faux({ read: zod(), from: { PersonId, Person, Parcel } });
const { make } = faux.scene();

const parcel = make(Parcel);
const ada = make(Person, { name: "Ada" });
const moved = make(Parcel, parcel, { personId: ada.id });

moved.person?.name; // => "Ada"
moved.senderId === parcel.senderId; // => true

make(Parcel, moved, { person: null }).personId; // => null
```

What you said by hand stays. Where a customer cannot be in that order any more, because the order needs an address and you said that this customer has none, the order gets another customer.

## One for each state

```ts
const orders = make.every(Order, "status");

Object.keys(orders); // => ["OPEN", "PAID", "REFUNDED"]
orders.PAID.receipt.number; // => "number 2"
orders.REFUNDED.refund.reason; // => "LATE"
```

It gives an object with one for each value, and each has the type of its state: `orders.PAID.receipt` compiles, and `orders.OPEN.receipt` does not. It works for every field with a fixed set of texts: a status, or an enum.

For a single one you need no more than its status:

```ts
make(Order, { status: "PAID" }).receipt.number; // => "number 1"
```

An order of which you say nothing is an order of any status, so there its receipt does not compile:

```ts expect-error=TS2339
make(Order).receipt;
```

This goes for a field of the row itself. In a union deeper inside, such as `{ author: { type: "DOCTOR" } }`, the right branch is made, and the type still has all of them.

The last change decides. Where a constant has the type of any change, or one `let` takes several states in turn, write the type of the order yourself:

```ts
import type { OutputOf } from "@priemskiyyy/faux";

let order: OutputOf<typeof Order> = make(Order, { status: "OPEN" });

order = make(Order, order, { status: "PAID" });
```

## The states that nobody thinks of

```ts
const small = make.smallest(Order);
const large = make.largest(Order);

small.lines.length; // => 1
"note" in small; // => false
large.lines.length; // => 20
large.note?.length; // => 200
```

`smallest` has the shortest lists and texts and nothing optional. A text without a limit is empty there, and so is an id that Faux cannot tell from a plain text. `largest` has the longest ones and everything optional. That is where a layout breaks. A list without a limit has 50 items in `largest`, and a tree inside a tree stays small. Where a rule refuses that again and again, there is a usual one instead of an error.

`broken` gives, for each field, an order that is wrong **in that field only**. It is for the code that has to notice:

```ts
const broken = make.broken(Order);

for (const wrong of Object.values(broken)) {
  Order.safeParse(wrong).success; // => false
}
```

These are no orders, so none of them is in `made`.

## Who was made

`made(Customer)` gives all customers of the scene, also those that others needed. `made.all()` gives every row that has an id, and what others belong to comes first:

```ts
make(Review);

made.all().map(({ name }) => name);
```

```ts answer
["customer", "customer", "order", "customer", "review"];
```
