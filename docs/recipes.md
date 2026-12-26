---
description: "Fill a database, feed stories and mocks, and use Faux next to what you have."
---

# Recipes

## Fill a database

`made.all()` gives every row with an id, and what others belong to comes first. So each foreign key is there when its row is written. Faux never writes to a database itself.

```ts
const { make, share, made } = faux.scene();

share(Workspace, { name: "Acme" });
make.many(Document, 3);

const written: string[] = [];

for (const { name, value } of made.all()) {
  // await db.insert(tables[name]).values(value);
  written.push(name);
}

written.slice(0, 5); // => ["workspace", "user", "document", "user", "document"]
```

Where two belong to each other, such as a team with a lead and a user with a team, no order is right. One of the two is written before the other one is there, so let the database check that key at the end of the transaction.

## A story for each state

```ts
import { faux } from "src/faux";

const orders = faux.scene().make.every(Order, "status");

const meta = { title: "OrderCard" };

export default meta;

export const Open = { args: { order: orders.OPEN } };
export const Paid = { args: { order: orders.PAID } };
export const Longest = { args: { order: faux.scene().make.largest(Order) } };
```

The same seed gives the same picture, so a visual test compares what changed in the code and nothing else.

## Answer a request

One scene at the top is a small backend: what one handler gives, another one finds.

```ts
import { faux } from "src/faux";

const { make, made } = faux.scene();

make.many(Order, 20);

const listOrders = () => made(Order);

const pay = (id: string) => {
  const order = made(Order).find((one) => one.id === id);

  if (order === undefined) {
    return null;
  }

  return make(Order, order, { status: "PAID" });
};

pay("order-3")?.status; // => "PAID"
listOrders()[2]?.status; // => "PAID"
```

## Effect

```ts
import { Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { Schema } from "effect";

const PersonId = Schema.String.pipe(Schema.brand("PersonId"));

const Person = Schema.Struct({ id: PersonId, name: Schema.String });
const Task = Schema.Struct({ id: Schema.String, owner: PersonId });

const faux = new Faux({ read: effect(), from: { Person, Task } });
const { make, made } = faux.scene();

make(Task).owner === made(Person)[0]?.id; // => true
```

A brand makes an id schema of its own, so Effect needs no more than that to say whose an id is. For schemas of both libraries, write `read: [zod(), effect()]`.

## Many seeds for one test

A test that should hold for every order can ask for many:

```ts
import { faux } from "src/faux";
import { expect, test } from "vitest";

for (let seed = 0; seed < 5; seed += 1) {
  test(`an order survives JSON, with seed ${seed}`, () => {
    const order = faux.scene({ seed }).make(Order);

    expect(JSON.parse(JSON.stringify(order))).toEqual(order);
  });
}
```
