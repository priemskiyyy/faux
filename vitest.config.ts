import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import type { Plugin } from "vitest/config";

const root = fileURLToPath(new URL(".", import.meta.url));

// The packages are tested as they are written, not as they were last built.
const packages = [
  { name: "@priemskiyyy/faux", source: "packages/core/src" },
  { name: "@priemskiyyy/faux-zod", source: "packages/adapters/zod/src" },
  { name: "@priemskiyyy/faux-effect", source: "packages/adapters/effect/src" },
  { name: "@priemskiyyy/faux-faker", source: "packages/adapters/faker/src" },
];

const findPackage = (specifier: string) => {
  for (const { name, source } of packages) {
    if (specifier === name) {
      return `${root}${source}/index.ts`;
    }

    if (specifier.startsWith(`${name}/`)) {
      return `${root}${source}/${specifier.slice(name.length + 1)}.ts`;
    }
  }

  return null;
};

const sources: Plugin = {
  name: "faux-package-sources",
  enforce: "pre",
  resolveId(specifier, importer) {
    // A specifier like `src/utils/about` belongs to the package whose `/src/` folder holds the importer.
    if (specifier.startsWith("src/") && importer !== undefined) {
      const boundary = importer.indexOf("/src/");
      const file = `${importer.slice(0, boundary)}/${specifier}.ts`;

      if (boundary >= 0 && existsSync(file)) {
        return file;
      }
    }

    return findPackage(specifier);
  },
};

// Every proof runs on the oldest Zod and the oldest Effect that Faux supports, too.
const oldest: Plugin = {
  name: "faux-oldest-libraries",
  enforce: "pre",
  resolveId(specifier) {
    if (!/^(?:zod|effect)(?:\/|$)/.test(specifier)) {
      return null;
    }

    return this.resolve(
      specifier.replace(/^(?:zod|effect)/, "$&-oldest"),
      `${root}proof/src/index.ts`,
      { skipSelf: true },
    );
  },
};

const shared = {
  include: ["packages/**/src/**/*.test.ts", "proof/src/**/*.test.ts"],
  // No test here is about time. Next to ten other checks a busy machine needs longer than the usual five seconds.
  testTimeout: 30_000,
};

export default defineConfig({
  test: {
    allowOnly: false,
    projects: [
      { plugins: [sources], test: { ...shared, name: "newest" } },
      { plugins: [sources, oldest], test: { ...shared, name: "oldest" } },
    ],
  },
});
