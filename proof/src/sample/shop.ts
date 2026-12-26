import { z } from "zod/v4";

// A package of schemas as it might be today. Nothing in it knows Faux.

export const CustomerId = z.string();

export const Customer = z.object({
  id: CustomerId,
  name: z.string(),
  email: z.email(),
});

export const Line = z.object({
  product: z.string(),
  price: z.number().int().min(1).max(500),
  count: z.number().int().min(1).max(9),
});

const base = {
  id: z.string(),
  customer: Customer.pick({ id: true, name: true }),
  lines: z.array(Line).min(1).max(20),
  total: z.number(),
  placed: z.object({ at: z.date() }),
  note: z.string().max(200).optional(),
};

const OpenOrder = z.object({ ...base, status: z.literal("OPEN") });

export const Order = z.discriminatedUnion("status", [
  OpenOrder,
  z.object({
    ...base,
    status: z.literal("PAID"),
    receipt: z.object({ number: z.string() }),
  }),
  z.object({
    ...base,
    status: z.literal("REFUNDED"),
    refund: z.object({ reason: z.enum(["BROKEN", "LATE"]) }),
  }),
]);

export const Review = z.object({
  id: z.string(),
  author: z.object({ id: CustomerId }),
  order: OpenOrder.pick({ id: true }),
  stars: z.number().int().min(1).max(5),
  text: z.string(),
  helpful: z.array(CustomerId),
  pinnedBy: z.object({ customerId: CustomerId.nullable() }),
});
