import { z } from "zod/v4";

// Small enough that a plain map can say all of it: every text that nobody said is named after its row.

export const CustomerId = z.string();
export const Customer = z.object({ id: CustomerId, name: z.string() });

export const ProductId = z.string();
export const Product = z.object({ id: ProductId, name: z.string() });

export const Order = z.object({
  id: z.string(),
  customer: Customer,
  productId: ProductId,
  note: z.string(),
});
