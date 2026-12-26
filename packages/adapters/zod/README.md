# @priemskiyyy/faux-zod

Reads the schemas of [Zod](https://zod.dev) 4 for [Faux](https://github.com/priemskiyyy/faux/blob/main/README.md): from `zod`, `zod/v4` and `zod/mini`.

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-zod
```

```ts
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";

const faux = new Faux({ read: zod(), from: schemas });

faux.scene().make(Customer).email; // => "person1@example.test"
```

- A fake is what a schema gives **out**: defaults are there, and a transform has run.
- A name from `.meta({ id: "order" })` is used where the schema has no name in `from`.
- It works with every Zod from 3.25.76 that has `zod/v4`.

[What Faux can guess, and what it cannot](https://github.com/priemskiyyy/faux/blob/main/docs/kinds.md)
