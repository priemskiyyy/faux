import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { expect, test } from "vitest";

const source = new URL(".", import.meta.url);

const read = (file: string) => readFileSync(new URL(file, source), "utf8");

const isShipped = (file: string) =>
  file.endsWith(".ts") &&
  !/\.(?:test|fixture)\.ts$|^(?:index|testing)\.ts$/.test(file);

const files = readdirSync(source, {
  recursive: true,
  encoding: "utf8",
}).filter(isShipped);

const entries = `${read("index.ts")}${read("testing.ts")}`;

const getExports = (file: string) => {
  const { statements } = ts.createSourceFile(
    file,
    read(file),
    ts.ScriptTarget.Latest,
    true,
  );

  const names = statements.flatMap((statement) => {
    const isExported =
      ts.canHaveModifiers(statement) &&
      ts
        .getModifiers(statement)
        ?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword) === true;

    if (!isExported) {
      return [];
    }

    if (ts.isVariableStatement(statement)) {
      return statement.declarationList.declarations.map(({ name }) =>
        name.getText(),
      );
    }

    if (
      ts.isFunctionDeclaration(statement) ||
      ts.isTypeAliasDeclaration(statement) ||
      ts.isClassDeclaration(statement)
    ) {
      return [statement.name?.text ?? "default"];
    }

    return ["something else"];
  });

  // Every signature of a function is a statement of its own.
  return [...new Set(names)];
};

test("every file that ships exports one thing, with the name of the file", () => {
  expect(files.length).toBeGreaterThan(30);
  expect(
    Object.fromEntries(files.map((file) => [file, getExports(file)])),
  ).toEqual(
    Object.fromEntries(files.map((file) => [file, [path.parse(file).name]])),
  );
});

test("everything is public that is not internal, and nothing else", () => {
  const isInternal = (file: string) => file.includes("internal/");

  const isEntry = (file: string) =>
    entries.includes(`"src/${file.slice(0, -3)}"`);

  expect(files.filter((file) => isEntry(file) === isInternal(file))).toEqual(
    [],
  );
});
