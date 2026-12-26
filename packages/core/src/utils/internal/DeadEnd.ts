import { FauxError } from "src/utils/FauxError";

/** Nothing is possible here, and nobody asked for it by hand. What may be left out is left out then, instead of an error. */
export class DeadEnd extends FauxError {}
