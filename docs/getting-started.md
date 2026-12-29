---
description: "Set Faux up once, write the first test, and see why each test has a scene of its own."
---

# Getting started

## 1. Set it up, once

Put it next to your tests, for example in `src/faux.ts`:

```ts
// src/faux.ts
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

export const faux = new Faux({ read: zod(), from: schemas });
```

- `read` is who can read your schemas: `zod()`, `effect()`, or both in a list.
- `from` is what else exists. `import * as` takes the whole module, so a schema that you add tomorrow is there too. Several modules are a list: `from: [shop, billing]`.

In the samples, `src/faux` is found by a path alias. Without one, write `./faux.js` or whatever your project does.

The names of the exports matter: `Order` gives `order-1`. Endings such as `OrderSchema` are fine, that is an order too.

## 2. Write a test

```ts
import { faux } from "src/faux";
import { expect, test } from "vitest";

const isOpen = ({ status }: { status: string }) => status === "OPEN";

test("a paid order is not open", () => {
  const { make } = faux.scene();

  expect(isOpen(make(Order, { status: "PAID" }))).toBe(false);
});
```

**Say only what the test is about.** This one is about the status, so nothing else stands in it. When `Order` gets a new field tomorrow, no test has to change.

## 3. One scene for each test

A scene is a small world of its own. It starts empty, and what you make in one scene is never in another one.

```ts
const one = faux.scene();
const two = faux.scene();

one.make(Order).id; // => "order-1"
one.make(Order).id; // => "order-2"
two.make(Order).id; // => "order-1"
```

Ids count in each scene: `order-1`, `order-2`. A uuid has its kind in the first block and its number in the last one, so the first order is never the first customer, and an id that is a number starts at 1 for every kind.

The same calls give the same data, on every run and every machine. Nothing in Faux reads the clock or rolls dice. Another version of Faux can give other data, and its changelog says so. For other data, use another seed:

```ts
const usual = faux.scene().make(Order);
const other = faux.scene({ seed: 2 }).make(Order);

faux.scene().make(Order); // => usual
other.total === usual.total; // => false
```

## 4. Compare with what was made

Do not write a made value such as `"order-1"` into a test. Compare with the order itself:

```ts
const { make, made } = faux.scene();

const review = make(Review, { stars: 5 });
const [order] = made(Order);

review.order.id === order?.id; // => true
```

One more field in a schema changes no other field. But one more **link** makes one more row, and then the numbers of the rows after it move. Whoever compares with the order does not notice.

## Next

[Everything that `make` can do](make.md), or [why an id leads nowhere](links.md).
