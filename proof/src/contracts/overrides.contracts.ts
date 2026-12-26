import type { Ending, OutputOf, Schema, Work } from "@priemskiyyy/faux";
import { Customer, Order } from "src/sample/shop";
import { given } from "src/contracts/given.fixture";
import { z } from "zod/v4";

const { make } = given;

make(Order);
make(Order, { status: "PAID", receipt: { number: "1" } });
make(Order, { receipt: { number: "1" } });
make(Order, { lines: [{ price: 5 }, {}], note: undefined });
make(Order, { status: "PAID" }, { note: "x" }, ({ total }, { number }) => ({
  note: `${total + number(1, 9)} euros`,
}));

// What a function gives is read like what is said by hand.
make(Order, () => ({ status: "PAID" }));
make(Order, { note: "x" }, ({ id }) => ({ status: "PAID", note: id }));
make.smallest(Order, () => ({ status: "PAID" }));
make.many(Order, 2, (_, { index }) => ({
  status: index === 1 ? "PAID" : "OPEN",
}));
make.many(Order, 2, (_, { pick }) => ({ status: pick(["PAID", "OPEN"]) }));

// A helper of your own may not know its schema yet, or that it is one of two.
export const makeFrom = <S extends Schema>(
  schema: S,
  work: Work<OutputOf<S>>,
) => make(schema, work);

export const makeAll = <S extends Schema>(
  schema: S,
  ...over: Ending<OutputOf<S>>
) => [make(schema, ...over), ...make.many(schema, 2, ...over)];

export const makeEither = (isOrder: boolean) =>
  make(isOrder ? Order : Customer, ({ id }) => ({ id: `${id}-1` }));

// @ts-expect-error a typo in a status [names "OPEN" "PAID" "REFUNDED"]
make(Order, { status: "PAYED" });
// @ts-expect-error a typo in a status, in many [names "OPEN" "PAID" "REFUNDED"]
make.many(Order, 2, { status: "PAYED" });
// @ts-expect-error a typo in the smallest [names "OPEN" "PAID" "REFUNDED"]
make.smallest(Order, { status: "PAYED" });
// @ts-expect-error a typo in the largest [names "OPEN" "PAID" "REFUNDED"]
make.largest(Order, { status: "PAYED" });
// @ts-expect-error a typo in a broken one [names "OPEN" "PAID" "REFUNDED"]
make.broken(Order, { status: "PAYED" });
// @ts-expect-error a typo in the second change [names "OPEN" "PAID" "REFUNDED"]
make(Order, { note: "x" }, { status: "PAYED" });
// @ts-expect-error a typo in a nested name [names nam]
make(Order, { customer: { nam: "Ada" } });
// @ts-expect-error a typo in a list [names prise]
make(Order, { lines: [{ prise: 5 }] });
// @ts-expect-error a typo in what a function gives [names nam]
make(Order, () => ({ customer: { nam: "Ada" } }));
// @ts-expect-error a function gives a wrong status
make(Order, () => ({ status: "PAYED" }));
// @ts-expect-error an open order has no receipt [names receipt]
make(Order, { status: "OPEN", receipt: { number: "1" } });
// @ts-expect-error a function comes last
make(Order, () => ({ note: "x" }), { status: "PAID" });
// @ts-expect-error half a date
make(Order, { placed: { at: { getTime: () => 5 } } });
// @ts-expect-error not a schema
make({ id: "string" });
// @ts-expect-error how many is a number
make.many(Order, { status: "PAID" });

const Place = z.object({
  id: z.string(),
  at: z.tuple([z.number(), z.string()]),
});

make(Place, { at: [5, "north"] });
// @ts-expect-error the second one of a pair is a text
make(Place, { at: [5, 5] });
// @ts-expect-error half a pair
make(Place, { at: [5] });
