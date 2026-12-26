import type { Schema } from "@priemskiyyy/faux";
import type { Field } from "src/packages/types/Field";

export const toFields = <One extends Schema, Optional>(
  fields: Field<One>[],
  toOptional: (schema: One) => Optional,
): Record<string, One | Optional> =>
  Object.fromEntries(
    fields.map(({ name, schema, isOptional }) => [
      name,
      isOptional ? toOptional(schema) : schema,
    ]),
  );
