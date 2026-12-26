# Faux

**Fake data from the schemas you already have. Always valid, readable, connected, and the same on every run.** For tests, seeds, stories and mocks.

```ts
// src/faux.ts
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

export const faux = new Faux({
  read: zod(), // what can read your schemas
  from: schemas, // what else exists
});
```

```ts
import { faux } from "src/faux";

const { make, made } = faux.scene(); // a new one for each test

const order = make(Order, { status: "PAID" });

order.receipt.number; // => "number 1"
made(Customer).length; // => 1
```

The test says that the order is paid, because that is what it is about. The receipt is there, because a paid order has one, and TypeScript knows that. And the customer who ordered was made too.

## Why do I need `from`?

**`make(Order)` says what to make. `from` says what else exists.**

An order holds the id of a customer, and nothing in it points to `Customer`:

```ts
import { z } from "zod";

export const CustomerId = z.string();

export const Customer = z.object({ id: CustomerId, name: z.string() });

export const Order = z.object({
  id: z.string(),
  customer: z.object({ id: CustomerId, name: z.string() }),
});
```

**The id schema is what connects them**: both have the same `CustomerId`. Only with both in view can Faux see that, and make the customer, too:

```ts
const { make, made } = faux.scene();

const order = make(Order);
const [customer] = made(Customer);

customer?.id; // => "customer-1"
order.customer; // => { id: "customer-1", name: customer?.name }
```

Without `from` it still works, but ids lead nowhere, and everything is called `one`:

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

const { make, made } = new Faux({ read: zod() }).scene();

make(Order).id; // => "one-1"
made(Customer); // => []
```

An id that is written as `z.string()` in both places has nothing in common, so it leads nowhere. Share the id schema, or [say whose id it is](docs/about.md#whose-id-a-plain-text-is) once.

## What you get

```ts
make(Review);
```

```ts answer
{
  id: "review-1",
  author: { id: "customer-1" },
  order: { id: "order-1" },
  stars: 4,
  text: "text 1",
  helpful: ["customer-3"],
}
```

Every id leads to somebody who was made too, and the same line gives the same review tomorrow, on your machine and in CI.

## What it does

| Write                                    | Get                                                       |
| ---------------------------------------- | --------------------------------------------------------- |
| `make(Order, { status: "PAID" })`        | one, filled up around what you say                        |
| `make.many(Order, 20)`                   | twenty, each its own                                      |
| `make(Order, open, { status: "PAID" })`  | the same order, a moment later                            |
| `make.every(Order, "status")`            | one for each status                                       |
| `make.smallest(Order)`, `make.largest()` | the shortest and the longest lists and texts              |
| `make.broken(Order)`                     | for each field, an order that is wrong in that field only |
| `share(Workspace)`                       | from now on, everything belongs to this one               |
| `made(Customer)`, `made.all()`           | everybody who was made, in an order that a database takes |
| `faux.explain(Note)`                     | where each id leads, and why                              |

## Install

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-zod
```

| Package                    | For                                                                       |
| -------------------------- | ------------------------------------------------------------------------- |
| `@priemskiyyy/faux`        | the core. It depends on nothing, and `/testing` has `sweep`               |
| `@priemskiyyy/faux-zod`    | schemas of Zod 4, also from `zod/mini`                                    |
| `@priemskiyyy/faux-effect` | schemas of Effect 4                                                       |
| `@priemskiyyy/faux-faker`  | real looking names and texts, from the Faker and the language you pass in |

All packages are ES modules. They are tested on Node 22.18 and 24, and their types with TypeScript 6 and 7.

## Read on

1. [Getting started](docs/getting-started.md): the first test
2. [Make](docs/make.md): all that `make`, `share` and `made` can do
3. [Whose id is it?](docs/links.md): how Faux finds what belongs together
4. [What a schema cannot say](docs/about.md): totals, prices and real names
5. [What Faux can guess](docs/kinds.md): and the list of what it cannot
6. [Errors](docs/errors.md): each one, and what to do
7. [Recipes](docs/recipes.md): a database, stories, mocks
8. [Sweep and readers](docs/testing.md): every schema of a package as a test, and another schema library
9. [Architecture](docs/internals/architecture.md): how it works inside, for whoever changes it

For a coding agent, the core brings a skill: `node_modules/@priemskiyyy/faux/skills/make-test-data/SKILL.md`.

Faux is for tests and tools. Never import it in code that ships.
