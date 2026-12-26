import type { Hint } from "@priemskiyyy/faux";
import { createNumber } from "src/utils/internal/createNumber";

const MOST = 4_294_967_295;

/** `5d1c02aa-0000-4000-8000-000000000001`: whose it is comes first and which one last, so that the id of a visit is never the id of a patient, too. */
export const createUuid = ({ name, owner, index }: Hint, version: number) => {
  const kind = name === "id" ? owner : name;
  const block = createNumber(kind)(0, MOST).toString(16).padStart(8, "0");

  return `${block}-0000-${version}000-8000-${`${index}`.padStart(12, "0")}`;
};
