# @priemskiyyy/faux

**Fake data from the schemas you already have. Always valid, readable, connected, and the same on every run.** For tests, seeds, stories and mocks.

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-zod
```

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
const [customer] = made(Customer); // the one who ordered was made too

order.customer.id === customer?.id; // => true
```

**`make(Order)` says what to make. `from` says what else exists.** An order holds the id of a customer, and nothing in it points to `Customer`. Only with both in view can Faux see whose id that is, and make that customer.

The core depends on nothing. Another package reads your schemas: [`@priemskiyyy/faux-zod`](https://github.com/priemskiyyy/faux/blob/main/packages/adapters/zod/README.md) for Zod 4, and [`@priemskiyyy/faux-effect`](https://github.com/priemskiyyy/faux/blob/main/packages/adapters/effect/README.md) for Effect 4.

[Everything else](https://github.com/priemskiyyy/faux/blob/main/README.md#read-on) is in the docs. A coding agent finds its skill in `skills/make-test-data/SKILL.md` of this package.
