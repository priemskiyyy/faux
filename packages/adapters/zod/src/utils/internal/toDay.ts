const DAY = 86_400_000;
const YEARS = 10_000;

export const toDay = (index: number) => (index % YEARS) * DAY;
