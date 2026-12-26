import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { workspace } from "./packages.mjs";

// The samples of a page. Each one is a module of its own.
//
// - What a sample uses and does not declare, such as `Order` or `make`, comes from `proof/src/docs`.
// - A sample whose first line is `// src/faux.ts` is that module for the others of its page.
// - `make(Order).id; // => "order-1"` is a promise, and it is held to it. So is a sample that is only an `answer`: that is what the last line above it gives.
// - `expect-error=TS2322` must not compile with just this error, and `throws=NO_VALUE` must throw just this one. A `text message` below it is the message, or a part of what the compiler says.

const FENCE = /^```(?:ts(?: (.*))?|text (message))$/;
// A fence that looks like code to a reader, and that nothing would compile.
const UNREAD = /^\s*(?:```|~~~)\W*(?:tsx?|[cm]ts|typescript)\b/i;
const PROMISE = /^ \/\/ => (.+)/;

const listMarkdown = (directory) =>
  readdirSync(path.join(workspace, directory), {
    recursive: true,
    withFileTypes: true,
  }).flatMap(({ name, parentPath }) => {
    if (!name.endsWith(".md") || parentPath.includes("node_modules")) {
      return [];
    }

    return [path.relative(workspace, path.join(parentPath, name))];
  });

/** Every page that a user of the library reads. */
export const pages = [
  "README.md",
  ...["docs", "packages"].flatMap(listMarkdown).sort(),
];

export const readSnippets = (page) => {
  const snippets = [];
  const gaps = [];
  let open = null;

  for (const [index, text] of readFileSync(path.join(workspace, page), "utf8")
    .split("\n")
    .entries()) {
    if (open !== null && text === "```") {
      snippets.push(open);
      open = null;
      continue;
    }

    if (open !== null) {
      open.body.push(text);
      continue;
    }

    const [match, options, message] = text.match(FENCE) ?? [];

    if (match !== undefined) {
      open = {
        page,
        line: index + 1,
        kind: message ?? options ?? "",
        body: [],
      };
    } else if (UNREAD.test(text)) {
      gaps.push(
        `${page}:${index + 1}: write this as \`\`\`ts at the start of the line, or nobody checks it`,
      );
    }
  }

  return { snippets, gaps };
};

const parse = (code) =>
  ts.createSourceFile("snippet.ts", code, ts.ScriptTarget.Latest, true);

const listBound = (name) => {
  if (ts.isIdentifier(name)) {
    return [name.text];
  }

  return name.elements.flatMap((one) => {
    if (ts.isOmittedExpression(one)) {
      return [];
    }

    return listBound(one.name);
  });
};

const listImported = ({ importClause }) => {
  const { name, namedBindings } = importClause ?? {};

  if (namedBindings === undefined) {
    return [name?.text];
  }

  if (ts.isNamespaceImport(namedBindings)) {
    return [name?.text, namedBindings.name.text];
  }

  return [name?.text, ...namedBindings.elements.map((one) => one.name.text)];
};

const listDeclared = (statement) => {
  if (ts.isVariableStatement(statement)) {
    return statement.declarationList.declarations.flatMap((one) =>
      listBound(one.name),
    );
  }

  if (ts.isImportDeclaration(statement)) {
    return listImported(statement);
  }

  return [statement.name?.text];
};

export const listExported = (code) =>
  parse(code).statements.flatMap((statement) => {
    if (!statement.getText().startsWith("export ")) {
      return [];
    }

    return listDeclared(statement);
  });

const listMissing = (code, given) => {
  const source = parse(code);
  const own = new Set(source.statements.flatMap(listDeclared));
  const missing = new Set();

  const visit = (node) => {
    if (ts.isIdentifier(node) && given.has(node.text) && !own.has(node.text)) {
      missing.add(node.text);
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  return [...missing];
};

/** The sample with its imports below, so that each line keeps its number. */
export const complete = (code, given) => {
  const imports = listMissing(code, given).map(
    (name) => `import { ${name} } from "${given.get(name)}";`,
  );

  return [code, "export {};", ...imports, ""].join("\n");
};

/** Each promise as an assertion, on the same line. */
const hold = (code) => {
  const source = parse(code);
  const held = [];

  const visit = (node) => {
    const [comment, value] = code.slice(node.end).match(PROMISE) ?? [];

    if (ts.isExpressionStatement(node) && comment !== undefined) {
      held.push({
        start: node.getStart(source),
        end: node.end + comment.length,
        text: `expectThat(${node.expression.getText(source)}).toEqual(${value});`,
      });
    } else {
      ts.forEachChild(node, visit);
    }
  };

  visit(source);

  if (held.length !== code.split("// => ").length - 1) {
    throw new Error(
      `Only an expression with a semicolon can promise something:\n${code}`,
    );
  }

  return held.reduceRight(
    (text, { start, end, text: assertion }) =>
      text.slice(0, start) + assertion + text.slice(end),
    code,
  );
};

const holdAnswer = (code, answer) => {
  if (answer === undefined) {
    return code;
  }

  const source = parse(code);
  const { expression } = source.statements.at(-1);

  return `${code.slice(0, expression.getStart(source))}expectThat(${expression.getText(source)}).toEqual(${answer.replace(/;\s*$/, "")});`;
};

export const toTest = ({ body, answer }, given) =>
  [
    complete(holdAnswer(hold(body.join("\n")), answer), given),
    'import { expect as expectThat, test as itRuns } from "vitest";',
    'itRuns("to its end", () => {});',
    "",
  ].join("\n");
