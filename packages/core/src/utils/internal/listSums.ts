import { getField } from "src/utils/internal/getField";
import { isList } from "src/utils/internal/isList";
import { isPlain } from "src/utils/internal/isPlain";

const add = (numbers: number[]) => numbers.reduce((all, one) => all + one, 0);

const listNumbers = (values: unknown[]) =>
  values.flatMap((one) => {
    if (typeof one !== "number") {
      return [];
    }

    return [one];
  });

/** The numbers that all items have under this name, and none where one of them has something else there. */
const listColumn = (items: unknown[], name: string) => {
  const numbers = listNumbers(items.map((item) => getField(item, name)));

  if (numbers.length < items.length) {
    return [];
  }

  return [numbers];
};

const listTotals = (value: unknown[]) => {
  const numbers = listNumbers(value);

  if (numbers.length === value.length) {
    return [add(numbers)];
  }

  const [first] = value;

  if (!isPlain(first)) {
    return [];
  }

  const columns = Object.keys(first).flatMap((name) => listColumn(value, name));
  const [left, right, ...others] = columns;

  if (left === undefined || right === undefined || others.length > 0) {
    return columns.map(add);
  }

  const products = left.map((one, at) => one * (right[at] ?? 0));

  return [products, left, right].map(add);
};

/** What a list adds up to: its numbers, a field of its items, or first the price times the count where they have just two. And how many there are. */
export const listSums = (value: unknown): number[] => {
  if (!isList(value)) {
    return [];
  }

  return [...listTotals(value), value.length];
};
