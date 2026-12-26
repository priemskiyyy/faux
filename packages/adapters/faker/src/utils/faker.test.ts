import { faker as german } from "@faker-js/faker/locale/de";
import { faker as english } from "@faker-js/faker/locale/en";
import type { Field } from "@priemskiyyy/faux";
import { faker } from "src/utils/faker";
import { expect, test } from "vitest";

const field: Field = {
  fake: "customer",
  name: "name",
  path: "name",
  type: "string",
  format: null,
  brand: null,
  seed: 5,
  index: 1,
};

test("the same seed gives the same value, also after another one was asked for", () => {
  const values = faker({ sdk: english });
  const first = values(field);

  values({ ...field, seed: 6 });

  expect(values(field)).toBe(first);
  expect(values({ ...field, seed: 6 })).not.toBe(first);
});

test("it speaks the language that was passed in", () => {
  expect(faker({ sdk: german })(field)).not.toBe(
    faker({ sdk: english })(field),
  );
});

test("the format says more than the name", () => {
  const values = faker({ sdk: english });

  expect(values({ ...field, format: "email" })).toMatch(/@/);
  expect(values({ ...field, format: "url" })).toMatch(/^https?:/);
  // Zod says "url" and Effect says "uri".
  expect(values({ ...field, format: "uri" })).toMatch(/^https?:/);
  expect(values({ ...field, format: "uuid", name: "city" })).toEqual(
    expect.any(String),
  );
});

test("what it does not know, it leaves to somebody else", () => {
  const values = faker({ sdk: english });

  expect(values({ ...field, name: "stars" })).toBeUndefined();
  expect(values({ ...field, type: "number" })).toBeUndefined();
  // Nothing that every object has is the name of a field that is known.
  expect(values({ ...field, name: "constructor" })).toBeUndefined();
});

test("a name fits who has it", () => {
  const values = faker({ sdk: english });

  const write = (fake: string, path = "name") =>
    values({ ...field, fake, path, seed: 7 });

  const ask = (one: () => string) => {
    english.seed(7);

    return one();
  };

  expect(write("customer")).toBe(ask(() => english.person.fullName()));
  expect(write("workspace")).toBe(ask(() => english.company.name()));
  expect(write("product")).toBe(ask(() => english.commerce.productName()));
  expect(write("city")).toBe(ask(() => english.location.city()));
  expect(write("billingCountry")).toBe(ask(() => english.location.country()));

  // Several of them are still what one of them is.
  expect(write("companies")).toBe(ask(() => english.company.name()));
  expect(write("suppliers")).toBe(ask(() => english.company.name()));
  expect(write("deliveryCities")).toBe(ask(() => english.location.city()));
  expect(write("countries")).toBe(ask(() => english.location.country()));

  for (const fake of ["user", "teamMember", "leadDoctor", "people", "staff"]) {
    expect(write(fake)).toBe(ask(() => english.person.fullName()));
  }

  // A part inside of an order says itself what it is.
  expect(write("order", "customer.name")).toBe(
    ask(() => english.person.fullName()),
  );
  expect(write("order", "supplier.name")).toBe(
    ask(() => english.company.name()),
  );
});

test("a thing without a name that people know keeps the readable one", () => {
  const values = faker({ sdk: english });

  expect(values({ ...field, fake: "project" })).toBeUndefined();
  expect(values({ ...field, fake: "tag" })).toBeUndefined();
  expect(values({ ...field, fake: "categories" })).toBeUndefined();
  expect(values({ ...field, fake: "statuses" })).toBeUndefined();

  // Nobody can list them all, so whatever is not known to be a person is none.
  for (const fake of ["depot", "zone", "warehouse", "room", "vehicle"]) {
    expect(values({ ...field, fake })).toBeUndefined();
  }
});
