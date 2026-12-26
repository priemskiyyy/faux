---
description: "What Faux writes for each kind of schema, and the whole list of what needs a word from you."
---

# What Faux can guess

Almost everything. Faux knows each format, limit and pattern of Zod 4 and Effect 4, and writes something that you can read: `customer 1`, `person1@example.test`, `https://example.test/1`. The whole value is then checked by your own schema. **What it refuses is never given to you.**

## What nobody can guess

These need a word from you. Where one of them may be left out, be `null` or an empty list, it is. Otherwise Faux throws [`NO_VALUE`](errors.md#no_value) and names the field.

Zod:

- `z.never()`
- `z.instanceof()` of your own class
- `z.custom()` with a rule that Faux cannot guess
- `z.custom()` without a rule
- `z.function()`
- `z.promise()`
- a pattern with a look behind, a back reference or `\p{…}`
- a rule that hardly any value passes
- a rule or a transform that is `async`

Effect:

- `Schema.Never`
- `Schema.instanceOf()` of your own class
- a pattern with a look behind, a back reference or `\p{…}`
- a rule that hardly any value passes

Say what a good one looks like, once:

```ts
import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

class Money {
  constructor(public cents: number) {}
}

const Fee = z.instanceof(Money);
const Invoice = z.object({ id: z.string(), fee: Fee });

const faux = new Faux({
  read: zod(),
  from: { Invoice, Fee },
  about: [about(Fee, { value: ({ number }) => new Money(number(1, 9) * 100) })],
});

faux.scene().make(Invoice).fee.cents % 100; // => 0
```

## Rules in code

A `refine` is a function, and Faux cannot look into it. It tries: another value each time, and only for the part that the rule is about. Rules between fields work this way, such as "`from` is before `to`", "at least one of both", "the same password again" or "the owner is one of the members". So do "it ends eight hours after it starts at the latest" and "the total is what the lines add up to". Two of these on one object work, too, and so does a rule between an order and its customer. Somebody is found who is like that, but a customer who was there before stays as they are. Rules between fields also work when you say one of the two:

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Trip = z
  .object({ id: z.string(), from: z.int().max(20), to: z.int().max(20) })
  .refine(({ from, to }) => from < to);

const { make } = new Faux({ read: zod(), from: { Trip } }).scene();
const trip = make(Trip);

trip.from < trip.to; // => true
make(Trip, { to: -40 }).from < -40; // => true
```

That `net` and `tax` make `total` is only met by chance. With small numbers it is, and with large ones the schema refuses every try. There `about` says how one follows from the others.

Faux does not wait for a rule or a transform that is `async`, so neither `about` nor a value by hand helps there. Give Faux the schema without that rule, and add the rule where you parse.

A rule that wants one certain text, such as an object as JSON in a string, is met by no try. Then Faux throws [`NO_VALUE`](errors.md#no_value) for a rule of one field, and [`REFUSED`](errors.md#refused) for a rule over several. `about` helps with both: `value` says what a good one looks like, and `fields` how one follows from the others.

## Sets, maps and records

What is inside of them belongs to somebody, like everywhere else. An id in a set is the id of a real one, and in a map or a record by id, **the key is the id of what stands there**.

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const BookId = z.string();
const Book = z.object({ id: BookId, title: z.string() });

const Library = z.object({
  id: z.string(),
  books: z.map(BookId, Book),
  lentIds: z.set(BookId),
});

const faux = new Faux({ read: zod(), from: { BookId, Book, Library } });
const { make, made } = faux.scene();

const { books, lentIds } = make(Library);
const ids = made(Book).map(({ id }) => id);

[...books].every(([id, book]) => id === book.id); // => true
[...lentIds].every((id) => ids.includes(id)); // => true
```

You give a real `Set` or `Map`, and a function gets real ones. In a set of fixed texts, TypeScript wants to know which ones: `new Set(["A"] as const)`. In a record it is enough to say a part of what stands at a key: `{ [ada.id]: { isOn: true } }` is Ada, only that she is on.

In a set each value is there once. So where you `share` a customer, a set of customers has only that one, unless its schema asks for more.

## Classes and options of Effect

A `Schema.Class` is a row like any other, and an instance of it comes out. You can say single fields of it, or give an instance. The same goes for a `Schema.Option`, a `HashSet`, a `HashMap`, a `Chunk` and a `Redacted`.

```ts
import { Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { Option, Schema } from "effect";

const CustomerId = Schema.String.pipe(Schema.brand("CustomerId"));

class Customer extends Schema.Class<Customer>("Customer")({
  id: CustomerId,
  name: Schema.String,
}) {
  get initial() {
    return this.name.slice(0, 1);
  }
}

const Order = Schema.Struct({
  id: Schema.String,
  customer: Customer,
  approvedBy: Schema.Option(CustomerId),
});

const faux = new Faux({ read: effect(), from: { Customer, Order } });
const { make } = faux.scene();
const anna = make(Customer, { name: "Anna" });

make(Order, { customer: { name: "Ada" } }).customer.initial; // => "A"
make(Order, { customer: anna }).customer === anna; // => true

const approvedBy = Option.some(anna.id);

Option.getOrNull(make(Order, { approvedBy }).approvedBy) === anna.id; // => true
```

What you give is always the real thing: `Option.some(id)` and `Option.none()`, `Chunk.make("a")`, `HashMap.make(["a", 1])`, `DateTime.makeUnsafe("2030-01-01")`. Only of a class you can say a few fields instead, and a method or a getter is none of them.

**An instance that you give is that very one**, also in every later version of the row. So whatever it holds besides its fields is still there, and one of a subclass stays one.

A class refuses a wrong instance of itself, so there is none, and `make.broken(Customer)` is empty.

A `structuredClone` of a `HashSet` or a `HashMap` is none any more, because the copy has lost its methods. Faux refuses it and says so.

## Open objects

Something like a `z.looseObject()` or a `.catchall()` of Zod, or a `Schema.StructWithRest()` of Effect, takes more than it names. Faux makes the fields that it names, and keeps whatever else you say:

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Click = z.looseObject({ id: z.string(), type: z.literal("CLICK") });

const { make } = new Faux({ read: zod(), from: { Click } }).scene();
const click = make(Click, { x: 10 });

make(Click); // => { id: "click-2", type: "CLICK" }
make(Click, click, { y: 20 }); // => { id: "click-1", type: "CLICK", x: 10, y: 20 }
```

## Defaults and transforms

A fake is what your schema gives **out**, not what goes in: defaults are there, and a transform has run.

```ts
import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { z } from "zod";

const Setting = z.object({
  id: z.string(),
  theme: z.enum(["LIGHT", "DARK"]).default("DARK"),
  size: z.string().transform((text) => text.length),
});

const { make } = new Faux({ read: zod(), from: { Setting } }).scene();

typeof make(Setting).size; // => "number"
```

So such a fake is no request that your schema would read again. For the body of a request, make the schema without the transform.

Zod cannot check what came out of a transform. So Faux checks such a schema part by part, and trusts what you say of the changed part yourself. The same goes for `z.preprocess()` and `.pipe()`: Faux makes what the right side takes, inside of the limits of the left one.
