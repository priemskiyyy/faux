const ZONES = [
  "Europe/Berlin",
  "America/New_York",
  "Asia/Tokyo",
  "Europe/London",
  "America/Sao_Paulo",
  "Africa/Nairobi",
  "Australia/Sydney",
  "Asia/Kolkata",
  "America/Los_Angeles",
];

/** Another time zone for each number, and the usual one for a schema that takes only that. Every formatter throws for one that there is not. */
export const listZones = (index: number) => [
  ZONES[(index - 1) % ZONES.length],
  "Europe/Berlin",
];
