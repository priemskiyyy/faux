import type { Reader, Shape } from "@priemskiyyy/faux";
import type { Column, Table } from "src/tables/Table";

const isTable = (value: unknown): value is Table =>
  typeof value === "object" && value !== null && "table" in value;

const isText = (value: unknown) => typeof value === "string";

const text = (key: unknown): Shape => ({
  is: "value",
  key,
  type: "string",
  format: null,
  brand: null,
  fits: isText,
  readable: ({ name, owner, index }) => [
    name === "id" ? `${owner}-${index}` : `${name} ${index}`,
  ],
  make: (seed) => seed,
  smallest: () => ["a"],
  largest: () => ["a".repeat(50)],
});

const readColumn = (column: Column): Shape => {
  if (column.is === "text") {
    return text(Symbol("text"));
  }

  const link: Shape = {
    is: "link",
    key: column,
    to: column.of,
    field: column.field,
  };

  if (!column.isOptional) {
    return link;
  }

  return {
    is: "union",
    key: Symbol("optional"),
    of: [link, { is: "literal", key: null, value: null }],
  };
};

/** The reader for it, with the four functions that the docs ask for. */
export const readTables = (): Reader => {
  const seen = new Map<unknown, Shape>();

  const read = (table: Table) => {
    const { name, columns } = table.table;

    const shape: Shape = {
      is: "object",
      key: table,
      fits: null,
      fields: [
        { name: "id", isOptional: false, shape: text(`${name}Id`) },
        ...Object.entries(columns).map(([field, column]) => ({
          name: field,
          isOptional: false,
          shape: readColumn(column),
        })),
      ],
    };

    seen.set(table, shape);

    return shape;
  };

  const toTable = (schema: unknown) => {
    if (!isTable(schema)) {
      throw new TypeError("This is no table.");
    }

    return schema;
  };

  return {
    reads: isTable,
    name: (schema) => toTable(schema).table.name,
    shape: (schema) => seen.get(schema) ?? read(toTable(schema)),
    problem: () => null,
  };
};
