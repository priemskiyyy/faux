/** What a field holds, in whichever member of a union has it. */
export type At<T, Key> = T extends unknown
  ? Key extends keyof T
    ? T[Key]
    : never
  : never;
