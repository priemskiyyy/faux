---
description: "Say once what no schema can: totals, prices, real names, and whose a plain id is."
---

# What a schema cannot say

A schema says what is allowed. It does not say that a total is the sum of the lines. `about` does, once, next to the setup and never in the schema package:

```ts
// src/faux.ts
import * as schemas from "@acme/schemas";
import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

type Line = { price: number; count: number };

const sum = (lines: Line[]) =>
  lines.reduce((total, { price, count }) => total + price * count, 0);

export const faux = new Faux({
  read: zod(),
  from: schemas,
  about: [
    about(schemas.Order, { fields: { total: ({ lines }) => sum(lines) } }),
    about(schemas.Note, { links: { customerId: schemas.Customer } }),
    about(schemas.Price, { value: ({ number }) => number(1, 9) * 100 }),
  ],
});
```

Each one stands alone, so a package can have a list of them, and it is typed after its schema.

## A field that is worked out

`fields` is for one that depends on the others. The function is given everything else, also what you said yourself:

```ts
import { faux } from "src/faux";

const { make } = faux.scene();

make(Order, {
  lines: [
    { price: 5, count: 2 },
    { price: 1, count: 3 },
  ],
}).total; // => 13
```

Where the total is more than its own schema allows, Faux takes other lines. Only when none of them fit, it says so.

Who says a total in a test gets that one:

```ts
import { faux } from "src/faux";

faux.scene().make(Order, { total: 7 }).total; // => 7
```

A part may take less than what comes out, such as an invoice that is only for orders from 100 on. Then Faux looks for an order with such a total. Where it finds none, the order says what the invoice needs.

## Whose id a plain text is

```ts
import { faux } from "src/faux";

const { make, made } = faux.scene();
const note = make(Note);

note.customerId === made(Customer)[0]?.id; // => true
faux.explain(Note)[0]; // => { field: "customerId", to: "customer", because: "you said so with about" }
```

It is for a field of the object itself. If you can change the schema, share its id schema instead: see [whose id is it](links.md#an-id-leads-nowhere).

## What a good one looks like

`value` is for a small schema that is used in many places: a price, an address, an amount of money.

```ts
import { faux } from "src/faux";

faux.scene().make(Note).price % 100; // => 0
```

`make.smallest` and `make.largest` take the limits of the schema first, where it has some, because that is what they are for.

It counts for the schema itself, everywhere. `Price.optional()` is a price too, and `Price.min(200)` is another schema:

```ts
import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Price = z.int().min(1).max(900);

const Lamp = z.object({
  id: z.string(),
  price: Price.optional(),
  old: Price.min(200),
});

const { make } = new Faux({
  read: zod(),
  from: { Lamp },
  about: [about(Price, { value: () => 5 })],
}).scene();

make(Lamp).price; // => 5
make(Lamp).old === 5; // => false
```

## What it is called

`name` is for when the name of the export is not a good one:

```ts
import * as schemas from "@acme/schemas";
import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

const faux = new Faux({
  read: zod(),
  from: schemas,
  about: [about(Order, { name: "purchase" })],
});

faux.scene().make(Order).id; // => "purchase-1"
```

## Real looking values

`person 1` is good in a test: it is short, and you see at once that it is not real. For stories and screenshots, pass in the Faker that you have:

```ts
import { faker as sdk } from "@faker-js/faker/locale/de";
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { faker } from "@priemskiyyy/faux-faker";
import { zod } from "@priemskiyyy/faux-zod";

const faux = new Faux({
  read: zod(),
  from: schemas,
  values: [faker({ sdk })],
});

faux.scene().make(Customer).name; // => "Darleen Geiger"
```

It is as deterministic as the rest: the same seed gives the same names. Another version of Faker can give others.

`values` takes functions of your own, too. The first one that knows a field wins, and what the schema refuses is not taken:

```ts
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import type { Values } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

const cities = ["Berlin", "Bonn", "Bremen"];

const products: Values = ({ path, seed }) => {
  if (path !== "lines.product") {
    return undefined;
  }

  return cities[seed % cities.length];
};

const faux = new Faux({ read: zod(), from: schemas, values: [products] });
const [line] = faux.scene().make(Order).lines;

cities.includes(line?.product ?? ""); // => true
```
