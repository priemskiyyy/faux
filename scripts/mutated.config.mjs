import { readFileSync } from "node:fs";
import config from "../vitest.config.ts";

const { MUTATED_FILE, MUTATED_CODE } = process.env;

/** Gives Vitest another text for one file, so that no mistake is ever written into the checkout. */
const mutated = {
  name: "faux-mutated",
  enforce: "pre",
  load: (file) => {
    if (file !== MUTATED_FILE) {
      return null;
    }

    return readFileSync(MUTATED_CODE, "utf8");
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
        plugins: [...newest.plugins, mutated],
        // The cache of Vitest goes by the file on the disk, which is always the right one.
        test: { ...newest.test, fsModuleCache: false },
      },
    ],
  },
};
