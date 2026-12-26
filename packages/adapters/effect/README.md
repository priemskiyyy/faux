# @priemskiyyy/faux-effect

Reads the schemas of [Effect](https://effect.website) 4 for [Faux](https://github.com/priemskiyyy/faux/blob/main/README.md).

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-effect
```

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

- A brand makes an id schema of its own. That is all Faux needs to know whose an id is.
- A fake is the `Type` of a schema, not what it is encoded to.

[What Faux can guess, and what it cannot](https://github.com/priemskiyyy/faux/blob/main/docs/kinds.md)
