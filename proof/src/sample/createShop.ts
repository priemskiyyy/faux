import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import * as shop from "src/sample/shop";

type Line = { price: number; count: number };

export const sum = (lines: Line[]) =>
  lines.reduce((total, { price, count }) => total + price * count, 0);

/** The one Faux of the package, as a user has it next to the tests. */
export const createShop = () =>
  new Faux({
    read: zod(),
    from: shop,
    about: [
      about(shop.Order, { fields: { total: ({ lines }) => sum(lines) } }),
    ],
  });
