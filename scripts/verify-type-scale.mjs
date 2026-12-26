import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { performance } from "node:perf_hooks";
import ts from "typescript";
import { workspace } from "./packages.mjs";

// A real package has hundreds of schemas, and an editor checks the tests that use them on every key. This writes 500 connected ones with two uses each, and measures.
// The seconds depend on the machine, so only the number of type instantiations is a limit: it is the same everywhere.

const FILES = 25;
const SCHEMAS = 20;
const LIMIT = { instantiations: 750_000 };

const directory = path.join(workspace, "proof", ".artifacts", "scale");
const range = (length) => Array.from({ length }, (_, index) => index);

const toSchema = (file, index) => {
  const name = `Kind${file}x${index}`;
  const before = index === 0 ? null : `Kind${file}x${index - 1}`;

  const link =
    before === null
      ? "z.string()"
      : `z.object({ id: ${before}Id, own: ${before}.shape.own }).nullable()`;

  return `
export const ${name}Id = z.string().brand("${name}Id");
export const ${name} = z.object({
  id: ${name}Id,
  own: z.string(),
  link: ${link},
  amounts: z.array(z.object({ price: z.number(), count: z.int() })),
  state: z.discriminatedUnion("is", [
    z.object({ is: z.literal("OPEN") }),
    z.object({ is: z.literal("DONE"), by: z.string() }),
  ]),
  note: z.string().optional(),
});`;
};

const toUse = (file, index) => {
  const name = `Kind${file}x${index}`;

  return `
export const one${name} = make(${name}, { state: { is: "DONE" }, amounts: [{ price: 5 }] });
export const many${name} = make.many(${name}, 3, ({ own }) => ({ note: own }));`;
};

rmSync(directory, { recursive: true, force: true });
mkdirSync(directory, { recursive: true });

for (const file of range(FILES)) {
  const names = range(SCHEMAS).map((index) => `Kind${file}x${index}`);

  writeFileSync(
    path.join(directory, `schemas${file}.ts`),
    `import { z } from "zod/v4";
${names.map((_, index) => toSchema(file, index)).join("\n")}
`,
  );

  writeFileSync(
    path.join(directory, `uses${file}.ts`),
    `import type { Scene } from "@priemskiyyy/faux";
import { ${names.join(", ")} } from "./schemas${file}";

declare const scene: Scene;
const { make } = scene;
${names.map((_, index) => toUse(file, index)).join("\n")}
`,
  );
}

const config = path.join(directory, "tsconfig.json");

writeFileSync(
  config,
  JSON.stringify({
    extends: path.join(workspace, "tsconfig.json"),
    include: ["*.ts"],
    exclude: [],
  }),
);

const { fileNames, options } = ts.parseJsonConfigFileContent(
  ts.readConfigFile(config, ts.sys.readFile).config,
  ts.sys,
  directory,
);

// The same schemas without a use, to know what Zod costs on its own.
const check = (rootNames) => {
  const program = ts.createProgram({ rootNames, options });
  const start = performance.now();
  const diagnostics = ts.getPreEmitDiagnostics(program);

  return {
    seconds: (performance.now() - start) / 1000,
    instantiations: program.getInstantiationCount(),
    diagnostics,
  };
};

const base = check(fileNames.filter((file) => file.includes("schemas")));
const all = check(fileNames);

if (all.diagnostics.length > 0) {
  console.error(
    ts.formatDiagnostics(all.diagnostics.slice(0, 5), {
      getCanonicalFileName: (name) => name,
      getCurrentDirectory: () => workspace,
      getNewLine: () => "\n",
    }),
  );
  process.exit(1);
}

const native = spawnSync(
  path.join(workspace, "tools/typescript-7/node_modules/.bin/tsc"),
  ["--noEmit", "--extendedDiagnostics", "-p", config],
  { encoding: "utf8" },
);

if (native.status !== 0) {
  console.error(native.stdout, native.stderr);
  process.exit(1);
}

const nativeSeconds = native.stdout.match(/Total time:\s+([\d.]+)s/)?.[1];
const instantiations = all.instantiations - base.instantiations;
const count = FILES * SCHEMAS;

console.log(
  `${count} schemas with two uses each: ${instantiations} instantiations on top of ${base.instantiations} (limit ${LIMIT.instantiations}). TypeScript ${ts.version}: ${all.seconds.toFixed(2)}s, ${base.seconds.toFixed(2)}s without the uses. TypeScript 7: ${nativeSeconds}s in total.`,
);

if (instantiations > LIMIT.instantiations) {
  console.error(
    "Too many. Simplify `Deep` first, and only then raise the limit.",
  );
  process.exit(1);
}
