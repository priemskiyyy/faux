---
description: "A test for every schema of a package with sweep, and a reader for another schema library."
---

# Sweep and readers

`@priemskiyyy/faux/testing` has two helpers for your own tests. Both take the `test` of your runner: Vitest, Jest, Bun, or whatever takes a name and a function.

## Every schema of a package

`sweep` makes each schema of a package with twenty seeds, as usual, smallest and largest. It fails where a fake is not valid, is not the same the second time, or cannot be made without a word from you. A schema that brings thousands of others has fewer seeds, and one that is only the id of another one has a single seed.

```ts
// src/schemas.test.ts
import * as schemas from "@acme/schemas";
import { sweep } from "@priemskiyyy/faux/testing";
import { faux } from "src/faux";
import { test } from "vitest";

sweep({ test, faux, from: schemas });
```

Run it once when you start with Faux: it shows all at once what needs an `about`. Keep it, and somebody who adds a schema that nobody can guess hears about it in the same pull request.

Each test may take a minute, because runners give up after five seconds and `largest` of a schema that everything belongs to is a lot of data. For Vitest, Jest, Bun and Node there is nothing to set.

## Another schema library

The core knows no library. A reader is a small object with four functions:

| Function  | Answers                                                                    |
| --------- | -------------------------------------------------------------------------- |
| `reads`   | is this a schema of my library?                                            |
| `name`    | the name that the schema has in itself, or `null`                          |
| `shape`   | the schema as one of six shapes: object, list, union, literal, link, value |
| `problem` | what is wrong with this value, or `null`. It has the last word             |

A value may say with `near` what comes right after it. Only a value that your library made up needs that, for a rule such as "it starts before it ends".

Each shape has a `key`, and **the same schema has the same key wherever it is used**. That is how Faux finds out whose an id is.

`testReader` proves a new one, with the same few schemas written in your library. Here it proves the reader of Zod:

```ts
import { testReader } from "@priemskiyyy/faux/testing";
import { zod } from "@priemskiyyy/faux-zod";
import { test } from "vitest";
import { z } from "zod";

const PersonId = z.string().min(1);
const Person = z.object({ id: PersonId, name: z.string() });

const Team = z.object({
  id: z.string().min(1),
  kind: z.enum(["A", "B", "C"]),
  lead: Person.pick({ id: true }),
  members: z.array(Person).min(1).max(3),
  boss: PersonId.nullable(),
  nick: z.string().optional(),
  size: z.int().min(1).max(9),
  short: z.string().min(2).max(5),
  isOpen: z.boolean(),
  state: z.discriminatedUnion("is", [
    z.object({ is: z.literal("NEW") }),
    z.object({ is: z.literal("DONE"), by: z.string() }),
  ]),
  range: z
    .object({ from: z.int().min(0).max(20), to: z.int().min(0).max(20) })
    .refine(({ from, to }) => from <= to),
});

const FolderId = z.string().min(1);
const Folder = z.object({ id: FolderId, parent: FolderId.nullable() });

const Reply = z.object({
  id: z.string(),
  get replies() {
    return z.array(Reply);
  },
});

testReader({
  test,
  read: zod(),
  samples: { PersonId, Person, Team, Folder, Reply },
});
```
