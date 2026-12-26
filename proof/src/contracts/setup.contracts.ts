import type {
  FauxErrorCode,
  FauxOptions,
  Reader,
  Values,
} from "@priemskiyyy/faux";
import { FauxError } from "@priemskiyyy/faux";
import { use } from "src/contracts/given.fixture";
import * as shop from "src/sample/shop";

declare const read: Reader;
declare const values: Values;

const options: FauxOptions[] = [
  { read },
  { read: [read, read], from: shop, seed: 2 },
  { read, from: [shop, shop], values: [values] },
];

const error = new FauxError({ code: "NO_VALUE", message: "Nobody knows" });
const code: FauxErrorCode = error.code;

use(options, code);

// @ts-expect-error without a reader, nobody knows what a schema is
use({ from: shop } satisfies FauxOptions);
// @ts-expect-error a wrong code
use(new FauxError({ code: "NOPE", message: "" }));
