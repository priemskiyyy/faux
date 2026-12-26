import { spawn } from "node:child_process";
import { availableParallelism } from "node:os";
import { performance } from "node:perf_hooks";
import { workspace } from "./packages.mjs";

// Everything else uses the built packages. No limit depends on the time, so the rest runs side by side, the slow ones first.
const FIRST = [
  "build",
  "lint:prettier",
  "lint:skills",
  "lint:words",
  "verify:release",
];

const REST = [
  "test:package",
  "test:scale",
  "lint:eslint",
  "test:lint",
  "test:contracts",
  "test:any",
  "lint:typescript",
  "verify:docs",
  "build:docs",
  "test:unit",
];

const run = (name) =>
  new Promise((resolve) => {
    const start = performance.now();
    const output = [];
    const child = spawn("pnpm", ["--silent", "run", name], { cwd: workspace });

    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));
    child.on("close", (code) => {
      const seconds = ((performance.now() - start) / 1000).toFixed(1);
      const lines = Buffer.concat(output).toString().trimEnd().split("\n");

      if (code === 0) {
        console.log(`ok     ${name} (${seconds}s) ${lines.at(-1)}`);
      } else {
        console.log(`FAILED ${name} (${seconds}s)\n${lines.join("\n")}`);
      }

      resolve(code === 0);
    });
  });

const runAll = async (names) => {
  const waiting = [...names];
  const answers = [];

  const work = async () => {
    for (let name = waiting.shift(); name !== undefined;) {
      answers.push(await run(name));
      name = waiting.shift();
    }
  };

  await Promise.all(Array.from({ length: availableParallelism() }, work));

  return !answers.includes(false);
};

const isRight = (await runAll(FIRST)) && (await runAll(REST));

if (!isRight) {
  process.exit(1);
}

console.log(`\nAll ${FIRST.length + REST.length} checks passed.`);
