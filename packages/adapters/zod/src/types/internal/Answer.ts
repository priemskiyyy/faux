/** What Zod says of a value. */
export type Answer =
  | { isRight: true; output: unknown }
  | {
      isRight: false;
      problem: string;
      /** The schema threw, so this says nothing of the value. */
      isBroken: boolean;
    };
