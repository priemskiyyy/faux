import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import { readTables } from "src/tables/readTables";
import type { Table } from "src/tables/Table";
import { beforeEach, describe, expect, test } from "vitest";
import { z } from "zod/v4";

const customers = {
  Type: { id: "", code: "", name: "" },
  table: {
    name: "customers",
    columns: { code: { is: "text" }, name: { is: "text" } },
  },
} satisfies Table;

const orders = {
  Type: { id: "", customerId: "", billedTo: "" },
  table: {
    name: "orders",
    columns: {
      customerId: {
        is: "owner",
        of: () => customers,
        field: "id",
        isOptional: false,
      },
      // Not the id, and called like nobody's.
      billedTo: {
        is: "owner",
        of: () => customers,
        field: "code",
        isOptional: false,
      },
    },
  },
} satisfies Table;

type Parent = { id: string; parent: string | null };

const parent: Parent = { id: "", parent: null };

const folders: Table & { Type: Parent } = {
  Type: parent,
  table: {
    name: "folders",
    columns: {
      parent: {
        is: "owner",
        of: () => folders,
        field: "id",
        isOptional: true,
      },
    },
  },
};

const from = { customers, orders, folders };
const faux = new Faux({ read: readTables(), from });

let { make, made } = faux.scene();

beforeEach(() => {
  ({ make, made } = faux.scene());
});

describe("a schema that says itself whom a field belongs to", () => {
  test("leads there, whatever the field is called", () => {
    const order = make(orders);
    const [customer, ...others] = made(customers);

    expect(others).toEqual([]);
    expect(order.customerId).toBe(customer?.id);
    expect(order.billedTo).toBe(customer?.code);
    expect(made.all().map(({ name }) => name)).toEqual(["customers", "orders"]);
  });

  test("is the reason that explain gives", () => {
    const because = "the schema itself says so";

    expect(faux.explain(orders)).toEqual([
      { field: "customerId", to: "customers", because },
      { field: "billedTo", to: "customers", because },
    ]);
  });

  test("what you say of it stays, and another field of a row is no id", () => {
    const ada = make(customers, { name: "Ada" });
    const order = make(orders, { customerId: ada.id });

    expect(order).toEqual({
      id: "orders-1",
      customerId: ada.id,
      billedTo: ada.code,
    });

    expect(made(customers)).toEqual([ada]);

    expect(make(orders, { billedTo: "R-7" })).toEqual({
      id: "orders-2",
      customerId: "customers-2",
      billedTo: "R-7",
    });
  });

  test("a later version keeps it", () => {
    const order = make(orders);
    const later = make(orders, order, { billedTo: "R-7" });

    expect(later).toEqual({ ...order, billedTo: "R-7" });
    expect(made(customers)).toHaveLength(1);
  });

  test("a tree ends", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make.many(folders, 3);

      const ids = made(folders).map(({ id }) => id);
      const parents = made(folders).flatMap(({ parent }) => parent ?? []);

      expect(parents.filter((one) => !ids.includes(one))).toEqual([]);
    }
  });

  test("next to schemas of another library", () => {
    const Note = z.object({ id: z.string(), text: z.string() });

    const { make } = new Faux({
      read: [readTables(), zod()],
      from: [from, { Note }],
    }).scene();

    expect(make(orders).customerId).toBe("customers-1");
    expect(make(Note).id).toBe("note-1");
  });
});
