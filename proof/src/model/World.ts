import type { Kind } from "src/model/Kind";
import type { Customer, Order } from "src/model/shop";
import type { z } from "zod/v4";

/** What should be in `made`, in plain lists. It knows nothing of schemas, seeds or tries. */
export type World = Record<Kind, z.infer<typeof Customer>[]> & {
  order: z.infer<typeof Order>[];
  shared: Record<Kind, string | null>;
};
