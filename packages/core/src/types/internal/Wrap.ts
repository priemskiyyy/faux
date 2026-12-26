/**
 * How the real thing is made from a plain one, and the other way round: an instance of a class from its fields, a `Set` from a list. Only the outermost layer, because what is inside of it has its own.
 */
export type Wrap<Plain extends object> = {
  /** The same for two that make the same: the class, or a name. */
  kind: unknown;
  /** It never throws. What cannot be made stays plain, and then the schema refuses it. */
  close: (plain: Plain) => unknown;
  /** `null` for everything that is not one of these. */
  open: (value: unknown) => Plain | null;
};
