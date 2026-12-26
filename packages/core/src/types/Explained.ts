/**
 * Where a field leads, and how Faux knows. `to` is `null` for an id that nobody owns.
 *
 * @example
 * ```ts
 * faux.explain(Note);
 * // [{ field: "customerId", to: "customer", because: "you said so with about" }]
 * ```
 */
export type Explained = {
  field: string;
  to: string | null;
  because: string;
};
