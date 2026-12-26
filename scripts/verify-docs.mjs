import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import ts from "typescript";
import { workspace } from "./packages.mjs";
import {
  complete,
  listExported,
  pages,
  readSnippets,
  toTest,
} from "./snippets.mjs";
import { toAnchor } from "./toAnchor.mjs";

// Every sample of the READMEs, the docs and the skills compiles, runs, and gives what it promises. What a fence can say is in `snippets.mjs`.

const proof = path.join(workspace, "proof");
const given = path.join(proof, "src/docs");
const output = path.join(proof, ".artifacts/docs");

const failures = [];
let checked = 0;

const read = (file) => readFileSync(path.join(workspace, file), "utf8");

const names = new Map(
  readdirSync(given).flatMap((file) => {
    const module = `src/docs/${path.basename(file, ".ts")}`;
    const code = readFileSync(path.join(given, file), "utf8");

    return listExported(code).map((name) => [name, module]);
  }),
);

const write = (file, text) => {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
};

const readOption = ({ kind }, name) =>
  kind.match(new RegExp(`\\b${name}=(\\w+)`))?.[1];

/** An answer and a message belong to the sample above them. */
const join = (snippets) => {
  const joined = [];

  for (const snippet of snippets) {
    if (["answer", "message"].includes(snippet.kind)) {
      joined.push({
        ...joined.pop(),
        [snippet.kind]: snippet.body.join("\n"),
      });
    } else {
      joined.push(snippet);
    }
  }

  return joined;
};

const toThrowing = ({ base, message }, code) => {
  const error = JSON.stringify({ code, message });

  return `import { expect, test } from "vitest";
test("it throws", () => expect(import("./${path.basename(base)}")).rejects.toMatchObject(${error}));
`;
};

rmSync(output, { recursive: true, force: true });

const samples = pages.flatMap((page) => {
  const { snippets, gaps } = readSnippets(page);

  failures.push(...gaps);

  return join(snippets).map((snippet) => {
    const directory = path.join(output, page.replace(/\W+/g, "-"));

    const [, module] =
      snippet.body[0]?.match(/^\/\/ (src\/[\w/-]+)\.ts$/) ?? [];

    const base = path.join(directory, module ?? `line-${snippet.line}`);

    return { ...snippet, module, base, file: `${base}.ts` };
  });
});

for (const sample of samples) {
  const code = complete(sample.body.join("\n"), names);
  const error = readOption(sample, "throws");

  if (existsSync(sample.file)) {
    failures.push(`${sample.page}:${sample.line}: this module is there twice`);
  }

  write(sample.file, code);

  if (error !== undefined) {
    write(`${sample.base}.test.ts`, toThrowing(sample, error));
  } else if (readOption(sample, "expect-error") === undefined) {
    write(`${sample.base}.test.ts`, toTest(sample, names));
  }
}

const { options } = ts.parseJsonConfigFileContent(
  ts.readConfigFile(path.join(proof, "tsconfig.json"), ts.sys.readFile).config,
  ts.sys,
  proof,
);

const judgeMessage = ({ page, line, message = "" }, found) => {
  const said = found.map(({ messageText }) =>
    ts.flattenDiagnosticMessageText(messageText, "\n"),
  );

  if (said.some((one) => one.includes(message))) {
    return [];
  }

  return [`${page}:${line}: "${message}" was expected, and it says ${said}`];
};

const judge = (sample, found) => {
  const { page, line } = sample;
  const expected = readOption(sample, "expect-error");
  const codes = found.map(({ code }) => `TS${code}`).join(", ");

  if (expected !== undefined && codes === expected) {
    return judgeMessage(sample, found);
  }

  if (expected !== undefined) {
    return [
      `${page}:${line}: ${expected} was expected, and there is ${codes || "no error"}`,
    ];
  }

  return found.map(({ file, start = 0, code, messageText }) => {
    const at = line + file.getLineAndCharacterOfPosition(start).line + 1;

    return `${page}:${at}: TS${code} ${ts.flattenDiagnosticMessageText(messageText, "\n")}`;
  });
};

const compile = (page) => {
  const own = samples.filter((sample) => sample.page === page);
  const directory = path.join(output, page.replace(/\W+/g, "-"));

  const program = ts.createProgram({
    rootNames: own.map(({ file }) => file),
    options: {
      ...options,
      // A sample may show a thing without using it.
      noUnusedLocals: false,
      paths: {
        "@acme/schemas": [path.join(given, "schemas.ts")],
        "src/*": [
          path.join(directory, "src/*"),
          path.join(given, "*"),
          path.join(proof, "src/*"),
        ],
      },
    },
  });

  const diagnostics = ts.getPreEmitDiagnostics(program);

  checked += own.length;

  for (const sample of own) {
    const found = diagnostics.filter(
      (one) => one.file?.fileName === sample.file,
    );

    failures.push(...judge(sample, found));
  }
};

for (const page of pages) {
  compile(page);
}

const listAnchors = (file) =>
  Array.from(read(file).matchAll(/^#+ (.+)$/gm), ([, heading]) =>
    toAnchor(heading),
  );

const REPOSITORY = "https://github.com/priemskiyyy/faux/blob/main/";

for (const page of pages) {
  for (const [, link] of read(page).matchAll(/\]\(([^)\s]+)\)/g)) {
    const isOwn = link.startsWith(REPOSITORY);

    if (/^https?:/.test(link) && !isOwn) {
      continue;
    }

    const [target, anchor] = link.replace(REPOSITORY, "").split("#");
    const base = isOwn ? "." : path.dirname(page);
    const file = target === "" ? page : path.join(base, target);

    if (!existsSync(path.join(workspace, file))) {
      failures.push(`${page}: ${link} leads nowhere`);
    } else if (anchor !== undefined && !listAnchors(file).includes(anchor)) {
      failures.push(`${page}: there is no heading for ${link}`);
    }

    // npm shows the README of a package far away from this repository.
    if (page.startsWith("packages/") && !isOwn) {
      failures.push(`${page}: ${link} has to start with ${REPOSITORY}`);
    }
  }
}

const readme = read("README.md");
const site = read("docs/.vitepress/config.mjs");

for (const page of pages) {
  if (!page.startsWith("docs/")) {
    continue;
  }

  const name = page.slice("docs/".length, -".md".length);
  const isStart = name === "index";

  // The README is the start page of the repository, as `docs/index.md` is that of the site.
  if (!isStart && !readme.includes(`(${page})`)) {
    failures.push(`README.md does not lead to ${page}`);
  }

  if (!site.includes(`link: "/${isStart ? "" : name}"`)) {
    failures.push(`docs/.vitepress/config.mjs does not list ${page}`);
  }

  if (!/^---\n(?:.+\n)*description: ".+"\n---\n/.test(read(page))) {
    failures.push(`${page} does not say in one line what it is about`);
  }
}

const codes = Array.from(
  read("packages/core/src/types/FauxErrorCode.ts").matchAll(/\| "(\w+)"/g),
  ([, code]) => code,
);

for (const code of codes) {
  if (!read("docs/errors.md").includes(`throws=${code}`)) {
    failures.push(`docs/errors.md has no sample that throws ${code}`);
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}

const { status, stdout, stderr } = spawnSync(
  process.execPath,
  [
    "node_modules/vitest/vitest.mjs",
    "run",
    "--config",
    "scripts/docs.config.mjs",
  ],
  { cwd: workspace, encoding: "utf8" },
);

if (status !== 0) {
  console.error(stdout, stderr);
  process.exit(1);
}

console.log(
  `${checked} samples on ${pages.length} pages compile, run, and give what they promise.`,
);
