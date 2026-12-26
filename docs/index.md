---
title: Faux
titleTemplate: Fake data from the schemas you already have
description: "Fake data from the schemas you already have. Always valid, readable, connected, and the same on every run."
---

# Faux

**Fake data from the schemas you already have. Always valid, readable, connected, and the same on every run.** For tests, seeds, stories and mocks.

[Get started](getting-started.md) · [Make](make.md) · [Whose id is it?](links.md) · [GitHub](https://github.com/priemskiyyy/faux)

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-zod
```

## The problem

A test about a paid order needs an order, the customer who ordered, the lines and a receipt. Written by hand, that is a page of code, and one line of it is what the test is about.

A helper with default values hides the rest. It works until the schema gets a new field, two orders have the same id, or the page asks for the customer and there is none.

But the schema knows all of that already.

## The same with Faux

```ts
import { faux } from "src/faux";

const { make, made } = faux.scene(); // a new one for each test

const order = make(Order, { status: "PAID" });
const [customer] = made(Customer);

order.receipt.number; // => "number 1"
order.customer; // => { id: "customer-1", name: customer?.name }
```

The test says that the order is paid, and nothing else. The receipt is there, because a paid order has one, and TypeScript knows that, too. The customer is a real one with an email address, because an order belongs to somebody.

## Four promises

1. **Always valid.** Your own schema checks every value before you get it, with every rule in it. What cannot be made is an error that says why, and never something wrong.
2. **Readable.** `order-1`, `customer 1`, `person1@example.test`. A test that fails says at once whom it is about.
3. **Connected.** Every id leads to somebody who was made, too, in a list, in a `Map`, and however deep. What an order says of its customer is true of the customer.
4. **The same on every run.** Nothing reads the clock or rolls dice. A new field in one schema does not change the values of the others.

## What Faux is not

It is no fake server and no client of a database, but it fills both. It has no random data without a seed. And it is for tests and tools: never import it in code that ships.

## Read on

- [Getting started](getting-started.md): the first test.
- [Make](make.md): every state, the limits, wrong ones, and the same one a moment later.
- [Whose id is it?](links.md): how Faux finds what belongs together.
- [What a schema cannot say](about.md): totals, prices and real names.
