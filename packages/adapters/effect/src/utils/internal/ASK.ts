import type { SchemaAST } from "effect";

/** A fake has nothing that its schema does not know. */
export const ASK: SchemaAST.ParseOptions = { onExcessProperty: "error" };
