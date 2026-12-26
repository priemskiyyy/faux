import type { Place } from "src/types/internal/Place";

export const atField = (place: Place, name: string): Place => ({
  path: place.path === "" ? name : `${place.path}.${name}`,
  names: [...place.names, name],
  spots: place.spots,
  depth: place.depth + 1,
});
