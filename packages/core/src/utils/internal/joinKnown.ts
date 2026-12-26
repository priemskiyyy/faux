import type { Known } from "src/types/internal/Known";

/** What `about` said of a union and of its member. The member knows better. */
export const joinKnown = (union: Known | null, member: Known | null) => {
  if (union === null || member === null) {
    return union ?? member;
  }

  return {
    links: new Map([...union.links, ...member.links]),
    fields: new Map([...union.fields, ...member.fields]),
    value: member.value ?? union.value,
  };
};
