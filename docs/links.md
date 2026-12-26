---
description: "How Faux finds the customer behind an id, and what to do where it cannot know."
---

# Whose id is it?

An order without its customer is of no use in a test that shows the name of the customer. So Faux makes both, and **an id always belongs to somebody who was made too**. Where it cannot know whose an id is, it says so, and never guesses between two.

## How Faux finds out

| In your schemas                                                      | What Faux does                                                                                               |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `CustomerId` in `Customer` and in `Order`                            | the id belongs to the one that has it as `id`                                                                |
| the same id schema with a `.describe()` or a `.meta()`               | it stays the same id schema                                                                                  |
| a whole `Customer` inside an order                                   | that is a real one                                                                                           |
| `Customer.pick({ id: true, name: true })`                            | the id and the name of a real one                                                                            |
| ids in a set, in an option, or as the keys of a map                  | each is the id of a real one, and a key is the id of what stands there                                       |
| several have the same id schema                                      | it belongs to the one it is named after, such as `teamId`. A uuid also in `mainTeam`, `teams` or `companies` |
| an id schema for other things too, such as one `Text` for everything | the field has to name the owner, or it leads nowhere                                                         |
| two brands of one schema                                             | in Effect each is its own. Zod gives back the same object, so the field has to name the owner                |
| `z.string()` that happens to be an id                                | nothing, until [`about`](about.md#whose-id-a-plain-text-is) says so                                          |
| two that need each other, or a tree                                  | it ends: left out, `null` or an empty list, wherever the schema allows that                                  |

An owner is an **exported** object with an `id`, in the modules that you gave to `from`. Export the id schema as well. Only then does Faux know that it is there for ids and nothing else, and a field such as `soldBy: CustomerId` leads to a customer. Otherwise the field has to be named after the owner: `customerId`, or only `customer` where it is a uuid or another format for ids. A plain text in `customer` may as well be a name.

An object that is only a part of another one, such as `Customer.pick({ id: true, name: true })`, is no owner, also when it is exported. What it says is true of the customer.

Faux knows such a part by three things: `CustomerRef` is named after `Customer`, has no field that `Customer` does not have, and shares a schema with it besides the id, or has nothing but the id. A small thing that belongs to a bigger one can look the same. `ProjectTag` with an id and a name is a tag, because it stands in `project.tags`. Where nothing says so, give it an id schema of its own.

## An id leads nowhere

Ask Faux. It says where each id leads, and why.

```ts
faux.explain(Note);
```

```ts answer
[
  {
    field: "customerId",
    to: null,
    because: "a plain text. Say whose id it is with about",
  },
  {
    field: "orderId",
    to: null,
    because: "a plain text. Say whose id it is with about",
  },
];
```

An id in a list or a set is `customerIds[]` there. In a map or a record, `customers[key]` is the key, and `customers[]` is what stands there.

There are three ways to make it lead to somebody. The first one is the best, because it makes your schemas better, too:

1. **Share the id schema.** Write `customerId: CustomerId` instead of `customerId: z.string()`. Two times `z.string()` are two schemas, and nothing says that they belong together.
2. **Name the field after the owner**, where one id schema is for all: `teamId`, or `team: z.object({ id: Id })`.
3. **Say it with `about`**: `about(Note, { links: { customerId: Customer } })`. It is for a field of the object itself, and not for a list or a deeper one. Those need the first way.

## One id schema for several kinds

`faux.unclear` lists the kinds that share an id schema. That is no mistake. But for those, only the name of a field can say whose an id is.

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Id = z.uuid();
const Team = z.object({ id: Id });
const Player = z.object({ id: Id, teamId: Id, boughtFrom: Id });

const faux = new Faux({ read: zod(), from: { Team, Player } });

faux.unclear; // => [["team", "player"]]
faux.explain(Player).map(({ field, to }) => [field, to]); // => [["teamId", "team"], ["boughtFrom", null]]
```

## One fake can bring many others

A review brings its author, its order, the customer of that order, and everybody who found it helpful. That is what makes the ids true, and in a large package one fake can bring a hundred rows. If that is too much, [`share`](make.md#all-belong-to-one) the few that all belong to.

A chain ends after six, and nobody who is being made is needed again. Where the schema allows nothing else, such as a required list of ids in a circle, the id is one of somebody who was not made.
