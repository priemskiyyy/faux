type Text = () => string;

/**
 * The part of Faker that is used here. Pass in the language you want.
 *
 * @example
 * ```ts
 * import { faker } from "@faker-js/faker/locale/de";
 *
 * const sdk: FakerLike = faker;
 * ```
 */
export type FakerLike = {
  seed: (value: number) => unknown;
  person: { fullName: Text; firstName: Text; lastName: Text };
  internet: { email: Text; url: Text };
  phone: { number: Text };
  location: { city: Text; streetAddress: Text; country: Text; zipCode: Text };
  company: { name: Text };
  commerce: { productName: Text };
  lorem: { sentence: Text; paragraph: Text };
  image: { url: Text };
};
