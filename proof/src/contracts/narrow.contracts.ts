import { Order } from "src/sample/shop";
import { given, said, use } from "src/contracts/given.fixture";
import { z } from "zod/v4";

const { make, share } = given;

const open = make(Order, { status: "OPEN", lines: [{ price: 5 }, {}] });
const paid = make(Order, open, { status: "PAID" });

const late: "BROKEN" | "LATE" = make(Order, paid, { status: "REFUNDED" }).refund
  .reason;

const numbers: string[] = [
  paid.receipt.number,
  make.smallest(Order, { status: "PAID" }).receipt.number,
  make.largest(Order, { status: "PAID" }).receipt.number,
  share(Order, { status: "PAID" }).receipt.number,
  ...make
    .many(Order, 3, { status: "PAID" })
    .map(({ receipt }) => receipt.number),
];

const byField: "PAID" = make(Order, { receipt: { number: "1" } }).status;
const two: "OPEN" | "PAID" = make(Order, { status: said.either }).status;

const Answer = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), value: z.number() }),
  z.object({ ok: z.literal(false), reason: z.string() }),
]);

const value: number = make(Answer, { ok: true }).value;
const reason: string = make(Answer, { ok: false }).reason;

use(late, numbers, byField, two, value, reason);

// @ts-expect-error an open one has no receipt, and you said that it is open
use(open.receipt);
// @ts-expect-error a note does not say which one it is
use(make(Order, { note: "x" }).receipt);
// @ts-expect-error it may be undefined, and then it says nothing
use(make(Order, { status: said.maybe }).receipt);
// @ts-expect-error any of them can be in there
use(make(Order, said.wide).receipt);
// @ts-expect-error the last one wins
use(make(Order, { status: "PAID" }, { status: "OPEN" }).receipt);
// @ts-expect-error a typo beside a status [names custmer]
make(Order, { status: "PAID", custmer: {} });
// @ts-expect-error a typo deep inside, beside a status [names nam]
make(Order, { status: "PAID", customer: { nam: "Ada" } });
// @ts-expect-error a typo in a list, beside a status [names prise]
make(Order, { status: "PAID", lines: [{ prise: 5 }] });
// @ts-expect-error a typo in the first of two changes [names nte]
make(Order, { nte: "x" }, { status: "PAID" });
