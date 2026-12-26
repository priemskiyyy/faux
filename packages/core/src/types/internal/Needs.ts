import type { RowState } from "src/types/internal/RowState";

/**
 * What a row has to be like, so that something can be a part of it or its id: a dog has to be one, whoever approves an admin, and whoever is called by a name has one.
 *
 * One of these has to be true. Where there is none, any row will do.
 */
export type Needs = RowState[];
