import type { Needs } from "src/types/internal/Needs";

/** What is needed of some fields only, because of the others nobody knows anything yet. */
export const narrowNeeds = (
  needs: Needs,
  isKnown: (name: string) => boolean,
): Needs => {
  const isOfKnown = ([name]: [string, unknown[]]) => isKnown(name);

  return needs.map(({ values, refused }) => ({
    values: new Map([...values].filter(isOfKnown)),
    refused: new Map([...refused].filter(isOfKnown)),
  }));
};
