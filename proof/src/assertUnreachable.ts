/** For the end of a list of cases, so that TypeScript says when one is missing. */
export const assertUnreachable = (value: never): never => {
  throw new Error(`Nobody thought of ${JSON.stringify(value)}.`);
};
