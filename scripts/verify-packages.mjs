import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import ts from "typescript";
import { packages, workspace } from "./packages.mjs";

// Packs every built package into `.artifacts/release` as it is published from there, installs the tarballs into an empty app, and uses them there.

const PEERS = ["@faker-js/faker", "effect", "zod"];
const release = path.join(workspace, ".artifacts/release");
const consumer = mkdtempSync(path.join(tmpdir(), "faux-consumer-"));

const run = (command, args, cwd = consumer) => {
  try {
    return execFileSync(command, args, {
      cwd,
      encoding: "utf8",
      stdio: "pipe",
    });
  } catch (error) {
    throw new Error(
      `${command} ${args.join(" ")} failed:\n${error.stdout}\n${error.stderr}`,
      { cause: error },
    );
  }
};

const FORBIDDEN = [ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.ReadonlyKeyword];

const verifyDeclaration = (file) => {
  const source = ts.createSourceFile(
    file,
    readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
  );

  const visit = (node) => {
    // `-readonly` takes one away.
    if (ts.isMappedTypeNode(node)) {
      assert(
        node.readonlyToken === undefined ||
          node.readonlyToken.kind === ts.SyntaxKind.MinusToken,
        `${file} adds readonly`,
      );
    }

    assert(
      !FORBIDDEN.includes(node.kind),
      `${file} exposes ${ts.SyntaxKind[node.kind]}`,
    );
    ts.forEachChild(node, visit);
  };

  visit(source);
};

try {
  rmSync(release, { recursive: true, force: true });

  const tarballs = packages.map(({ directory, manifest }) => {
    const root = path.join(workspace, directory);
    const artifacts = path.join(release, path.basename(manifest.name));

    mkdirSync(artifacts, { recursive: true });
    run("pnpm", ["exec", "publint", "--strict", directory], workspace);

    const [packed] = JSON.parse(
      run(
        "npm",
        ["pack", "--ignore-scripts", "--json", "--pack-destination", artifacts],
        root,
      ),
    );

    const files = packed.files.map((file) => file.path);
    const skills = path.join(root, "skills");

    for (const required of [
      "README.md",
      "LICENSE",
      "dist/index.js",
      "dist/index.d.ts",
      ...(existsSync(skills) ? readdirSync(skills) : []).map(
        (name) => `skills/${name}/SKILL.md`,
      ),
    ]) {
      assert(files.includes(required), `${manifest.name} ships no ${required}`);
    }

    assert.deepEqual(
      files.filter((file) => /^src\/|\.(?:test|fixture)\./.test(file)),
      [],
      `${manifest.name} ships files that nobody needs`,
    );

    for (const field of ["dependencies", "optionalDependencies"]) {
      assert.equal(manifest[field], undefined, `${manifest.name} has ${field}`);
    }

    // The keyword is the promise of TanStack Intent that there is one.
    assert(
      !manifest.keywords?.includes("tanstack-intent") ||
        files.some((file) => file.endsWith("/SKILL.md")),
      `${manifest.name} promises skills and ships none`,
    );
    assert(
      manifest.scripts?.["lint:typescript"] !== undefined,
      `${manifest.name} has no lint:typescript, so nobody checks its types`,
    );

    for (const file of readdirSync(path.join(root, "dist"), {
      recursive: true,
    })) {
      const source = path.join(root, "dist", file);

      if (!/\.(?:js|d\.ts)$/.test(file)) {
        continue;
      }

      assert(
        !/from\s+["']src\//.test(readFileSync(source, "utf8")),
        `${file} kept the src alias`,
      );

      if (file.endsWith(".d.ts")) {
        verifyDeclaration(source);
      }
    }

    const tarball = path.join(artifacts, packed.filename);
    const sum = createHash("sha256").update(readFileSync(tarball));

    // What is published is this very file, so the one who publishes can ask whether it still is.
    writeFileSync(
      path.join(artifacts, "SHA256SUMS"),
      `${sum.digest("hex")}  ${packed.filename}\n`,
    );

    return tarball;
  });

  writeFileSync(
    path.join(consumer, "package.json"),
    JSON.stringify({ name: "consumer", private: true, type: "module" }),
  );
  run("npm", [
    "install",
    "--offline",
    "--legacy-peer-deps",
    "--no-audit",
    "--no-fund",
    ...tarballs,
  ]);

  // The libraries that the adapters are for, as the workspace has them. Nothing is downloaded here.
  for (const peer of PEERS) {
    mkdirSync(path.dirname(path.join(consumer, "node_modules", peer)), {
      recursive: true,
    });
    symlinkSync(
      realpathSync(path.join(workspace, "proof/node_modules", peer)),
      path.join(consumer, "node_modules", peer),
    );
  }

  writeFileSync(
    path.join(consumer, "index.ts"),
    `import { faker as sdk } from "@faker-js/faker/locale/en";
import { about, Faux, FauxError } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { faker } from "@priemskiyyy/faux-faker";
import { sweep } from "@priemskiyyy/faux/testing";
import { zod } from "@priemskiyyy/faux-zod";
import { Schema } from "effect";
import type { Explained, FauxErrorCode } from "@priemskiyyy/faux";
import { z } from "zod";

const CustomerId = z.string();
const Customer = z.object({ id: CustomerId, city: z.string() });
const Order = z.object({ id: z.string(), customerId: CustomerId, total: z.number() });
const Note = Schema.Struct({ id: Schema.String, text: Schema.NonEmptyString });
const from = { CustomerId, Customer, Order, Note };

const faux = new Faux({
  read: [zod(), effect()],
  from,
  values: [faker({ sdk })],
  about: [about(Order, { fields: { total: () => 5 } })],
});

const { make, made } = faux.scene();
const order: { id: string; customerId: string; total: number } = make(Order);
const note: { id: string; text: string } = make(Note);
const [customer] = made(Customer);
const [explained]: Explained[] = faux.explain(Order);
const code: FauxErrorCode = new FauxError({ code: "NO_VALUE", message: "" }).code;
const swept: string[] = [];

sweep({ test: (name, run) => { run(); swept.push(name); }, faux, from });

console.log(code, order.id, order.total, note.id, customer?.id === order.customerId, explained?.to, swept.length);
`,
  );

  writeFileSync(
    path.join(consumer, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        strict: true,
        exactOptionalPropertyTypes: true,
        skipLibCheck: false,
        target: "es2022",
        module: "nodenext",
        lib: ["es2022", "dom"],
        types: [],
      },
    }),
  );

  for (const compiler of [
    "node_modules/.bin/tsc",
    "tools/typescript-7/node_modules/.bin/tsc",
  ]) {
    run(path.join(workspace, compiler), ["-p", "."]);
    assert.equal(
      run("node", ["index.js"]).trim(),
      "NO_VALUE order-1 5 note-1 true customer 4",
    );
  }

  console.log(
    `${packages.length} packages: packed, installed, type-checked on TypeScript 6 and 7, and run on Node ${process.version}.`,
  );
} finally {
  rmSync(consumer, { recursive: true, force: true });
}
