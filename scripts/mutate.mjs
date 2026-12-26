import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import path from "node:path";
import { clearTimeout, setTimeout } from "node:timers";
import { stripVTControlCharacters } from "node:util";
import { bonds } from "./mutations/bonds.mjs";
import { core } from "./mutations/core.mjs";
import { holders } from "./mutations/holders.mjs";
import { readers } from "./mutations/readers.mjs";
import { rules } from "./mutations/rules.mjs";
import { wraps } from "./mutations/wraps.mjs";
import { workspace } from "./packages.mjs";

// Plants one mistake at a time and asks the tests whether they notice. A test that nobody has seen failing proves little.
//
//   pnpm test:mutation            all of them
//   pnpm test:mutation customer   those with this word in their name or file

const MINUTE = 60_000;

const [word = ""] = process.argv.slice(2);
const folder = mkdtempSync(path.join(tmpdir(), "faux-mutations-"));

const mutations = [core, readers, wraps, holders, rules, bonds]
  .flat()
  .filter(({ why, file }) => why.includes(word) || file.includes(word));

const plant = ({ why, file, before, after }, index) => {
  const code = readFileSync(path.join(workspace, file), "utf8");
  const places = code.split(before).length - 1;

  if (places !== 1) {
    throw new Error(`"${why}" has ${places} places in ${file}, not one.`);
  }

  const planted = path.join(folder, `${index}.ts`);

  writeFileSync(
    planted,
    code.replace(before, () => after),
  );

  return planted;
};

/** Only a test that fails counts. A mistake that breaks the import of a file proves nothing. */
const ask = ({ file, tests }, planted) =>
  new Promise((resolve) => {
    const output = [];

    const child = spawn(
      "pnpm",
      [
        ...["exec", "vitest", "run", "--config", "scripts/mutated.config.mjs"],
        ...["--bail", "1", "--maxWorkers", "2"],
        ...tests,
      ],
      {
        cwd: workspace,
        env: {
          ...process.env,
          MUTATED_FILE: path.join(workspace, file),
          MUTATED_CODE: planted,
        },
        // A group of its own, because a signal to pnpm alone leaves the tests running.
        detached: true,
      },
    );

    const stop = () => process.kill(-child.pid, "SIGKILL");
    const timer = setTimeout(stop, 2 * MINUTE);

    process.once("exit", stop);

    child.stdout.on("data", (chunk) => output.push(chunk));
    child.stderr.on("data", (chunk) => output.push(chunk));

    child.on("close", (code) => {
      clearTimeout(timer);
      process.off("exit", stop);

      const text = stripVTControlCharacters(Buffer.concat(output).toString());

      // One that never ends is noticed by whoever waits for it.
      const isEndless = code === null;
      const isFailed = code !== 0 && /Tests\s+\d+ failed/.test(text);

      resolve({ isNoticed: isEndless || isFailed, text });
    });
  });

process.once("SIGINT", () => process.exit(130));
process.once("exit", () => rmSync(folder, { recursive: true, force: true }));

const missed = [];

const report = (mutation, { isNoticed, text }) => {
  if (isNoticed) {
    console.log(`noticed  ${mutation.why}`);

    return;
  }

  missed.push(mutation);
  console.log(`MISSED   ${mutation.why} (${mutation.file})`);

  if (!/Tests\s+\d+ passed/.test(text)) {
    console.log(text);
  }
};

const planted = mutations.map((mutation, index) => [
  mutation,
  plant(mutation, index),
]);

const work = async () => {
  for (let next = planted.shift(); next !== undefined;) {
    report(next[0], await ask(...next));
    next = planted.shift();
  }
};

await Promise.all(
  Array.from({ length: Math.ceil(availableParallelism() / 2) }, work),
);

console.log(
  `\n${mutations.length - missed.length} of ${mutations.length} planted mistakes are noticed.`,
);

if (missed.length > 0 || mutations.length === 0) {
  process.exit(1);
}
