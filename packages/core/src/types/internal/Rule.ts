/** A rule over a whole part, such as "from is not after to", or `null` where there is none. */
export type Rule = ((value: unknown) => boolean) | null;
