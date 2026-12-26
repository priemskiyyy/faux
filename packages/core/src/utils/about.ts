import type { About } from "src/types/About";
import type { KnowledgeFor } from "src/types/internal/KnowledgeFor";
import type { Schema } from "src/types/Schema";

/**
 * Says what a schema cannot say by itself. It stands next to the fakes, never in the schema package.
 *
 * @example
 * ```ts
 * about(Note, { links: { customerId: Customer } });
 * ```
 */
export const about = <S extends Schema>(
  schema: S,
  knowledge: KnowledgeFor<S>,
): About => ({ schema, ...knowledge });
