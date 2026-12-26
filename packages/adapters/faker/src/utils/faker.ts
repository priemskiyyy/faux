import type { Field, Values } from "@priemskiyyy/faux";
import type { FakerOptions } from "src/types/FakerOptions";
import type { Bearer } from "src/types/internal/Bearer";
import { findBearer } from "src/utils/internal/findBearer";

/**
 * Real looking names, cities and texts. It looks at the format of a field first, and then at its name.
 *
 * @example
 * ```ts
 * import { faker as sdk } from "@faker-js/faker/locale/de";
 *
 * new Faux({ read: zod(), from: schemas, values: [faker({ sdk })] });
 * ```
 */
export const faker = ({ sdk }: FakerOptions): Values => {
  const formats = new Map([
    ["email", sdk.internet.email],
    ["uri", sdk.internet.url],
    ["url", sdk.internet.url],
  ]);

  const names = new Map([
    ["firstName", sdk.person.firstName],
    ["lastName", sdk.person.lastName],
    ["email", sdk.internet.email],
    ["phone", sdk.phone.number],
    ["city", sdk.location.city],
    ["street", sdk.location.streetAddress],
    ["country", sdk.location.country],
    ["zip", sdk.location.zipCode],
    ["company", sdk.company.name],
    ["product", sdk.commerce.productName],
    ["title", sdk.lorem.sentence],
    ["text", sdk.lorem.paragraph],
    ["image", sdk.image.url],
    ["photo", sdk.image.url],
  ]);

  const bearers = {
    person: sdk.person.fullName,
    company: sdk.company.name,
    product: sdk.commerce.productName,
    city: sdk.location.city,
    country: sdk.location.country,
    thing: undefined,
  } satisfies Record<Bearer, (() => string) | undefined>;

  const findWriter = (field: Field) => {
    const byFormat = formats.get(field.format ?? "");

    if (byFormat !== undefined || field.name !== "name") {
      return byFormat ?? names.get(field.name);
    }

    return bearers[findBearer(field)];
  };

  return (field) => {
    const { type, seed } = field;
    const write = findWriter(field);

    if (type !== "string" || write === undefined) {
      return undefined;
    }

    sdk.seed(seed);

    return write();
  };
};
