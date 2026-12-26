/** What a value was before, or what the row says that it is a part of. It counts wherever nothing is said by hand and the schema can hold it. */
export type Base = {
  value: unknown;
  /** Whether a field that is missing in it is missing on purpose. */
  knows: (field: string) => boolean;
  /** The names of what an open object had besides its fields. All that are none of its fields, where this is not there. */
  others?: string[];
  /** Read from a row, so it has to stay. An earlier version gives way when a rule of the schema asks for it. */
  isFirm: boolean;
  /** Read from a row that came only for this one, so a clue may ask for somebody else. */
  isNew: boolean;
  /** The try in which it was new. It gives way only some tries later. */
  turn: number;
};
