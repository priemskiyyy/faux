import type { Place } from "src/types/internal/Place";

export const atSpot = (place: Place, spot: number): Place => ({
  path: place.path === "" ? `${spot}` : `${place.path}.${spot}`,
  names: place.names,
  spots: [...place.spots, spot],
  depth: place.depth + 1,
});
