import { Result, Schema, SchemaIssue } from "effect";
import { ASK } from "src/utils/internal/ASK";
import { isObject } from "src/utils/internal/isObject";

type Issue = SchemaIssue.Issue;

/** A class only says that something is no instance of it. What it was made from can say why. */
const askFields = (issue: Issue, value: unknown): Issue => {
  if (issue._tag !== "InvalidType" || issue.ast._tag !== "Declaration") {
    return issue;
  }

  const [fields] = issue.ast.typeParameters;

  if (fields?._tag !== "Objects" || !isObject(value)) {
    return issue;
  }

  const plain = Schema.make<Schema.ConstraintDecoder<unknown>>(fields);
  const result = Schema.decodeUnknownResult(plain, ASK)(value);

  if (Result.isSuccess(result)) {
    return issue;
  }

  return toReason(result.failure.issue, value);
};

/** What is at the end of a path, and nothing where there is no such thing. */
const follow = (value: unknown, path: PropertyKey[]): unknown => {
  const [name, ...rest] = path;

  if (name === undefined || !isObject(value)) {
    return value;
  }

  return follow(Reflect.get(value, name), rest);
};

/** The same mistake, said by the field that is wrong. `value` is what the whole was asked about. */
export const toReason = (issue: Issue, value: unknown): Issue => {
  if (issue._tag === "Pointer") {
    const inner = toReason(issue.issue, follow(value, [...issue.path]));

    return new SchemaIssue.Pointer(issue.path, inner);
  }

  if (issue._tag === "Composite") {
    const [first, ...others] = issue.issues;

    return new SchemaIssue.Composite(issue.ast, [
      toReason(first, value),
      ...others.map((one) => toReason(one, value)),
    ]);
  }

  return askFields(issue, value);
};
