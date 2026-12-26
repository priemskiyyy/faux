const LONGEST = 200;

export const toText = (value: unknown) => {
  if (value === undefined || typeof value === "function") {
    return typeof value;
  }

  const shown = new WeakSet();

  const text = JSON.stringify(value, (_, one: unknown) => {
    if (typeof one === "bigint") {
      return `${one}n`;
    }

    if (typeof one === "symbol") {
      return one.toString();
    }

    // Something that holds itself has no end.
    if (typeof one === "object" && one !== null) {
      if (shown.has(one)) {
        return "…";
      }

      shown.add(one);
    }

    return one;
  });

  if (text.length > LONGEST) {
    return `${text.slice(0, LONGEST)}…`;
  }

  return text;
};
