const isBroken = (value: unknown) => {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime());
  }

  return Number.isNaN(value);
};

/** What a transform gives for a text that it cannot use, also as a part of a list or an object. */
export const isNothing = (value: unknown) => {
  if (value === undefined || value === null) {
    return true;
  }

  return isBroken(value) || Object.values(value).some(isBroken);
};
