/** Every field that at least one member of a union has. */
export type Keys<T> = T extends unknown ? keyof T & string : never;
