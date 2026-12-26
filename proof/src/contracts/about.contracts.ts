import { about } from "@priemskiyyy/faux";
import { Customer, Line, Order } from "src/sample/shop";
import { z } from "zod/v4";

const Note = z.object({
  id: z.string(),
  customerId: z.string(),
  stars: z.number(),
});

about(Order, { fields: { status: () => "PAID" } });
about(Order, { fields: { status: "PAID" } });
about(Order, {
  name: "purchase",
  fields: { total: ({ lines }) => lines.length, note: "always the same" },
});
about(Note, {
  links: { customerId: Customer },
  fields: {
    stars: ({ customerId }, { number }) => customerId.length + number(1, 5),
  },
});
about(z.number().int(), { value: ({ number }) => number(1, 9) * 100 });

// @ts-expect-error a line has no id
about(Note, { links: { customerId: Line } });
// @ts-expect-error a customer is not a number
about(Note, { links: { stars: Customer } });
// @ts-expect-error a note has no such field [names custmer]
about(Note, { links: { custmer: Customer } });
// @ts-expect-error stars are a number
about(Note, { fields: { stars: () => "5" } });
// @ts-expect-error a price is a number
about(z.number().int(), { value: () => "5" });
// @ts-expect-error it is called links
about(Note, { link: { customerId: Customer } });

const Numbered = z.object({ id: z.number() });
const Tagged = z.object({ id: z.string().brand("TagId") });

const Links = z.object({
  id: z.string(),
  a: z.string().optional(),
  b: z.string().nullable(),
  c: z.number(),
  d: z.string(),
  e: z.string(),
});

about(Links, {
  links: { a: Customer, b: Customer, c: Numbered, d: Order, e: Tagged },
});
// @ts-expect-error this id is a number
about(Links, { links: { a: Numbered } });

const Branded = z.object({
  id: z.string(),
  tagId: z.string().brand("TagId"),
});

about(Branded, { links: { tagId: Tagged } });
// @ts-expect-error a customer has another brand
about(Branded, { links: { tagId: Customer } });
