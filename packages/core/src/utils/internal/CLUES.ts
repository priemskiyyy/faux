import type { Clue } from "src/types/internal/Clue";

/** Which of the values that go with it. All of them after the one before is the last resort, because one more field would change the others. */
const PLACES = [0, 1, 2, -1];

const toNeighbors = (step: number) =>
  PLACES.flatMap((from): Clue[][] => [
    [{ is: "neighbor", side: 1, step, from }],
    [{ is: "neighbor", side: -1, step, from }],
  ]);

const LISTS: Clue[] = [
  { is: "sum", from: 0 },
  { is: "sum", from: 1 },
  { is: "member", from: 0 },
];

/** A total and a time that both have a rule, or the owner and a time. */
const toBoth = (step: number) =>
  LISTS.flatMap((list): Clue[][] => [
    [list, { is: "neighbor", side: 1, step, from: 0 }],
    [list, { is: "neighbor", side: -1, step, from: 0 }],
  ]);

/** What is tried when no usual try meets a rule, the most likely one first. */
export const CLUES: Clue[][] = [
  ...toNeighbors(0),
  [{ is: "sum", from: 0 }],
  [{ is: "member", from: 0 }],
  ...toNeighbors(1),
  [{ is: "sum", from: 1 }],
  [{ is: "sum", from: 2 }],
  [{ is: "sum", from: 3 }],
  [{ is: "member", from: 1 }],
  ...toNeighbors(2),
  ...toNeighbors(3),
  ...toBoth(0),
  ...toBoth(1),
];
