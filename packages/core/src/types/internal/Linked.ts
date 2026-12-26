export type Linked = {
  id: unknown;
  value: unknown;
  /** Whether they came only for this one, so that they may still be somebody else. */
  isNew: boolean;
  /** Whether it is clear already what it has there, even if that is nothing. */
  isKnown: (field: string) => boolean;
  /** In a circle it is still being made, and only what is there already can be read. Here goes what is said of it nevertheless. */
  tell: (field: string, value: unknown) => void;
};
