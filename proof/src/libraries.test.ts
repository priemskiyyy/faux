import { about, Faux } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import { expect, test } from "vitest";
import { z } from "zod/v4";

const CustomerId = z.string();
const Customer = z.object({ id: CustomerId, name: z.string() });

const DocumentId = Schema.String.pipe(Schema.brand("DocumentId"));

const Document = Schema.Struct({
  id: DocumentId,
  title: Schema.String,
  customerId: Schema.String,
});

test("two libraries at once, and one can belong to the other", () => {
  const { make, made } = new Faux({
    read: [zod(), effect()],
    from: [
      { CustomerId, Customer },
      { DocumentId, Document },
    ],
    about: [about(Document, { links: { customerId: Customer } })],
  }).scene();

  const { id, title, customerId } = make(Document);

  expect([id, title]).toEqual(["document-1", "title 1"]);
  expect(made(Customer)).toEqual([{ id: customerId, name: "customer 1" }]);
  expect(made.all().map(({ name }) => name)).toEqual(["customer", "document"]);
});

test("a schema without its reader says which one is missing", () => {
  const { make } = new Faux({ read: zod() }).scene();

  expect(() => make(Document)).toThrow("No reader knows this schema");
});
