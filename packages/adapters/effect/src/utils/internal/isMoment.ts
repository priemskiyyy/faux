import type { SchemaAST } from "effect";
import { isObject } from "src/utils/internal/isObject";

const MOMENT = /^effect\/schema\/Date(?:Time\w+)?$/;

export const isMoment = ({ annotations }: SchemaAST.AST) => {
  const said = annotations?.["representation"];

  return isObject(said) && MOMENT.test(String(said["id"]));
};
