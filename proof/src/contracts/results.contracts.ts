import { Customer, Order, Review } from "src/sample/shop";
import { given, use } from "src/contracts/given.fixture";

const { make, made, share } = given;

const total: number | undefined = made(Order)[0]?.total;
const stars: number = make(Review, { stars: 5 }).stars;
const names: string[] = make.many(Customer, 3).map(({ name }) => name);
const { OPEN, PAID, REFUNDED } = make.every(Order, "status");
const receipt: string = PAID.receipt.number;
const reason: "BROKEN" | "LATE" = REFUNDED.refund.reason;
const broken: unknown = make.broken(Order).receipt;
const ada: string = share(Customer, { name: "Ada" }).id;

use(total, stars, names, receipt, reason, broken, ada);

for (const { name, schema, value } of made.all()) {
  use(name.length, schema, value);
}

// @ts-expect-error an open order has no receipt
use(OPEN.receipt);
// @ts-expect-error a note has no list of values [names "status"]
make.every(Order, "note");
// @ts-expect-error a typo in a reason [names "BROKEN" "LATE"]
make.every(Order, "status", { refund: { reason: "LAT" } });
// @ts-expect-error a typo in what is shared [names "OPEN" "PAID" "REFUNDED"]
share(Order, { status: "PAYED" });
// @ts-expect-error a typo in the name of what is shared
share(Customer, { nam: "Ada" });
// @ts-expect-error a customer has no broken status
use(make.broken(Customer).status);
// @ts-expect-error nobody knows what is in a row
use(made.all()[0]?.value.id);
