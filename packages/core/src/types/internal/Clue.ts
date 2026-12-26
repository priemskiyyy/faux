/** What a rule over several fields may be about, for when nothing else meets it. `from` counts the values that go with this one, and -1 is the last of them. */
export type Clue =
  /** It comes right after another one or right before it, as an end does. `step` is how far away. */
  | { is: "neighbor"; side: 1 | -1; step: number; from: number }
  /** It is what a list next to it adds up to, as a total is. */
  | { is: "sum"; from: number }
  /** It is one of a list next to it, as the main language is. */
  | { is: "member"; from: number };
