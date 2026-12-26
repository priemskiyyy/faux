/** What is in the same set already, or in the same map as a key. */
export type Taken = {
  items: unknown[];
  /** Whether the set is still too small. Only then somebody else has to come. */
  isShort: boolean;
};
