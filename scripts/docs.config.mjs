import { existsSync } from "node:fs";
import path from "node:path";
import config from "../vitest.config.ts";
import { workspace } from "./packages.mjs";

const proof = path.join(workspace, "proof");
const docs = path.join(proof, "src/docs");
const output = path.join(proof, ".artifacts/docs");

/** `src/faux` is a module of the same page, or one of those that all pages share. */
const shared = {
  name: "faux-docs",
  enforce: "pre",
  resolveId: (specifier, importer = "") => {
    if (specifier === "@acme/schemas") {
      return path.join(docs, "schemas.ts");
    }

    if (!specifier.startsWith("src/") || !importer.startsWith(output)) {
      return null;
    }

    const [page] = path.relative(output, importer).split(path.sep);

    const name = specifier.slice("src/".length);

    return [path.join(output, page, "src"), docs, path.join(proof, "src")]
      .map((directory) => path.join(directory, `${name}.ts`))
      .find(existsSync);
  },
};

const [newest] = config.test.projects;

export default {
  ...config,
  test: {
    ...config.test,
    projects: [
      {
        ...newest,
        plugins: [shared, ...newest.plugins],
        test: {
          ...newest.test,
          name: "docs",
          include: ["proof/.artifacts/docs/**/*.test.ts"],
        },
      },
    ],
  },
};
