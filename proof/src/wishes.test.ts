import { about, Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const read = zod();
const SEEDS = 100;
const percent = z.int().min(0).max(100);
const CustomerId = z.string().brand("CustomerId");

describe("a part that wants more of somebody than their schema does", () => {
  test("in two fields, next to one who wants nothing", () => {
    const Customer = z.object({
      id: CustomerId,
      name: z.string(),
      age: percent,
      score: percent,
    });

    const Loan = z.object({
      id: z.string(),
      taker: Customer,
      payer: z.object({
        id: CustomerId,
        age: z.int().min(18).max(100),
        score: z.int().min(50).max(100),
      }),
    });

    const faux = new Faux({ read, from: { CustomerId, Customer, Loan } });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { payer } = make(Loan);

      expect(made(Customer)).toContainEqual(expect.objectContaining(payer));
    }
  });

  test("where only one of the two has an end", () => {
    const RatingId = z.string().brand("RatingId");
    const Rating = z.object({ id: RatingId, stars: z.int().min(1).max(5) });

    const Hotel = z.object({
      id: z.string(),
      best: z.object({ id: RatingId, stars: z.int().min(4) }),
    });

    const faux = new Faux({ read, from: { RatingId, Rating, Hotel } });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { best } = make(Hotel);

      expect(made(Rating)).toEqual([best]);
    }
  });

  test("where the part and the row each have a rule of their own", () => {
    const Customer = z
      .object({ id: CustomerId, level: z.int().min(0).max(9) })
      .refine(({ level }) => level > 6);

    const Order = z.object({
      id: z.string(),
      payer: z.object({ id: CustomerId }),
      customer: z.object({
        id: CustomerId,
        level: z
          .int()
          .min(0)
          .max(9)
          .refine((level) => level % 2 === 1),
      }),
    });

    const faux = new Faux({ read, from: { CustomerId, Customer, Order } });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { customer } = make(Order, { payer: {} });
      const { customer: another } = make(Order);

      expect(made(Customer)).toContainEqual(customer);
      expect(made(Customer)).toContainEqual(another);
    }
  });

  test("where few are right for both rules, and the wrong ones cannot change", () => {
    const digit = z.int().min(0).max(9);

    const Customer = z
      .object({ id: CustomerId, from: digit, to: digit })
      .refine(({ from, to }) => from < to);

    const Visit = z.object({
      id: CustomerId,
      from: z.int().min(5).max(9),
      to: digit.refine((one) => one % 2 === 1),
    });

    const Trip = z.object({
      id: z.string(),
      visits: z.array(Visit).min(1).max(3),
    });

    const faux = new Faux({ read, from: { CustomerId, Customer, Trip } });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { visits } = make(Trip);

      expect(made(Customer)).toEqual(expect.arrayContaining(visits));
    }
  });
});

describe("what a part wants is nothing that somebody said", () => {
  const OrderId = z.string().brand("OrderId");
  const Line = z.object({ price: z.int().min(1).max(50) });

  const sum = (lines: z.output<typeof Line>[] = []) =>
    lines.reduce((all, { price }) => all + price, 0);

  const createInvoices = (count: number) => {
    const Order = z.object({
      id: OrderId,
      lines: z.array(Line).length(count),
      total: z.int().min(0),
    });

    const Invoice = z.object({
      id: z.string(),
      order: z.object({ id: OrderId, total: z.int().min(100) }),
    });

    const faux = new Faux({
      read,
      from: { OrderId, Order, Invoice },
      about: [about(Order, { fields: { total: ({ lines }) => sum(lines) } })],
    });

    return { faux, Order, Invoice };
  };

  test("so somebody is looked for where it is worked out like that", () => {
    const { faux, Order, Invoice } = createInvoices(4);

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { order } = make(Invoice);
      const lines = made(Order).flatMap((one) => one.lines);

      expect(made(Order)).toEqual([{ ...order, lines }]);
      expect(order.total).toBe(sum(lines));
    }
  });

  test("so where nobody can be like that it is true until something changes", () => {
    const { faux, Order, Invoice } = createInvoices(1);

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { order } = make(Invoice);
      const orders = made(Order);

      const later = orders.map(
        (one) => make(Order, one, { lines: [{ price: 5 }] }).total,
      );

      expect(orders).toEqual([expect.objectContaining(order)]);
      expect(later).toEqual([5]);
    }
  });

  test("so an empty list that you say stays empty", () => {
    const ProductId = z.string().brand("ProductId");
    const tags = z.array(z.string());
    const Customer = z.object({ id: CustomerId, lastId: OrderId.nullable() });
    const Product = z.object({ id: ProductId, tags, madeBy: CustomerId });

    const Basket = z.object({
      id: OrderId,
      products: z.array(z.object({ id: ProductId, tags: tags.min(1) })).min(1),
    });

    const faux = new Faux({
      read,
      from: { CustomerId, ProductId, OrderId, Customer, Product, Basket },
    });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Product, { tags: [] }).tags).toEqual([]);
      expect(make.smallest(Product).tags).toEqual([]);
    }
  });

  test("so a shared one that a part cannot be of stays as it is", () => {
    const ProductId = z.string().brand("ProductId");
    const tags = z.array(z.string());
    const Product = z.object({ id: ProductId, tags });

    const Basket = z.object({
      id: z.string(),
      product: z.object({ id: ProductId, tags: tags.min(1) }),
    });

    const faux = new Faux({ read, from: { ProductId, Product, Basket } });

    for (let seed = 0; seed < SEEDS; seed += 1) {
      const { make, made, share } = faux.scene({ seed });
      const empty = share(Product, { tags: [] });
      const { product } = make(Basket);

      expect(made(Product)).toEqual([empty, product]);
    }
  });
});

test("two that you describe differently are two, also in a circle", () => {
  const ProductId = z.string().brand("ProductId");
  const OrderId = z.string().brand("OrderId");
  const level = z.int().min(0).max(9);

  const Customer = z.object({
    id: CustomerId,
    level,
    orderId: OrderId.nullable(),
  });

  const Product = z.object({
    id: ProductId,
    others: z.array(z.object({ id: CustomerId, level })),
    customer: Customer,
  });

  const Order = z.object({
    id: OrderId,
    products: z.array(Product).length(2),
    customers: z.array(Customer).length(2),
  });

  const faux = new Faux({
    read,
    from: { CustomerId, ProductId, OrderId, Customer, Product, Order },
  });

  for (let seed = 0; seed < SEEDS; seed += 1) {
    const { make, made } = faux.scene({ seed });

    const { others, customer } = make(Product, {
      others: [{ level: 8 }, { level: 9 }],
      customer: { level: 7 },
    });

    const ids = [...others, customer].map(({ id }) => id);

    expect(new Set(ids).size).toBe(3);
    expect(made(Customer)).toContainEqual(customer);
  }
});

test("parts in parts that nobody can be right for come to an end", () => {
  const level = z.int().min(0).max(9);
  let asked = 0;

  // Nobody is a seven, and every part wants one.
  const isNoSeven = ({ level }: { level: number }) => {
    asked += 1;

    return level !== 7;
  };

  const seven = level.refine((one) => one === 7);
  const ShopId = z.string().brand("ShopId");
  const ProductId = z.string().brand("ProductId");
  const OrderId = z.string().brand("OrderId");
  const Customer = z.object({ id: CustomerId, level }).refine(isNoSeven);
  const customer = z.object({ id: CustomerId, level: seven });

  const Shop = z
    .object({ id: ShopId, level, owner: customer, tenant: customer })
    .refine(isNoSeven);

  const shop = z.object({ id: ShopId, level: seven, owner: customer });

  const Product = z
    .object({ id: ProductId, level, here: shop, there: shop })
    .refine(isNoSeven);

  const product = z.object({ id: ProductId, level: seven, here: shop });

  const Order = z
    .object({ id: OrderId, level, first: product, second: product })
    .refine(isNoSeven);

  const faux = new Faux({
    read,
    from: {
      CustomerId,
      ShopId,
      ProductId,
      OrderId,
      Customer,
      Shop,
      Product,
      Order,
    },
  });

  expect(faux.scene().make(Order).level).not.toBe(7);
  expect(asked).toBeLessThan(5000);
});
