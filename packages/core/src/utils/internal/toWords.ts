/** `customerIds`, `customer_ids` and `customerIDs` are all `customer`, `ids`. */
export const toWords = (name: string) =>
  name
    .replace(/IDs(?![a-z])/g, "Ids")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    // `VATId` is `vat`, `id`.
    .replace(/([A-Z])([A-Z][a-z])/g, "$1 $2")
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter((word) => word !== "");
