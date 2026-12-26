import { Faux } from "@priemskiyyy/faux";
import { zod } from "@priemskiyyy/faux-zod";
import * as schemas from "src/docs/schemas";

/** What a sample of the docs calls `faux`, where it does not set up its own. */
export const faux = new Faux({ read: zod(), from: schemas });
