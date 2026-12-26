/**
 * What a function of yours is given to decide with. The same seed gives it the same answers.
 *
 * @example
 * ```ts
 * make.many(Document, 20, (_, { pick }) => ({ author: { id: pick(people).id } }));
 * ```
 */
export type Tools = {
  /** 1 for the first of its kind in this scene, 2 for the second. */
  index: number;
  /** One of these. */
  pick: <Item>(some: ArrayLike<Item>) => Item;
  /** A whole number between these two, and both can come up. */
  number: (from: number, to: number) => number;
};
