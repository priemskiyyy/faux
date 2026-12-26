const LOOK = /^\(\?<?[=!]/;
/** One sign of a pattern: an escaped one, a whole set, or any other. */
const SIGN = /^(?:\\.|\[(?:\\.|[^\]\\])*\]|.)/s;
const EDGE = /^\\b$/i;

/** A pattern without the parts that only look ahead or behind. More texts follow it, and all that follow the whole pattern are among them. */
export const dropLooks = (source: string) => {
  let rest = source;
  let kept = "";
  /** How many groups are open inside of one that looks. */
  let depth = 0;

  while (rest !== "") {
    const sign = SIGN.exec(rest)?.[0] ?? rest;
    const isInside = depth > 0;
    const isOpening = isInside ? sign === "(" : LOOK.test(rest);

    rest = rest.slice(sign.length);

    if (isOpening) {
      depth += 1;

      continue;
    }

    if (isInside) {
      depth -= sign === ")" ? 1 : 0;

      continue;
    }

    kept += EDGE.test(sign) ? "" : sign;
  }

  return kept;
};
