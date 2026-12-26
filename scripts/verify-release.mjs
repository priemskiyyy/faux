import assert from "node:assert/strict";
import { appendFileSync, globSync, readFileSync } from "node:fs";
import path from "node:path";
import { packages, workspace } from "./packages.mjs";

// Asks whether everything that a release needs is there. With `RELEASE_TAG`, also whether that one package may go out now.

const SCOPE = "@priemskiyyy/";
const CORE = `${SCOPE}faux`;
const REPOSITORY = "https://github.com/priemskiyyy/faux";

const changelog = readFileSync(path.join(workspace, "CHANGELOG.md"), "utf8");
const byName = new Map(packages.map((one) => [one.manifest.name, one]));
const { version: shared } = byName.get(CORE).manifest;
const [major, minor] = shared.split(".").map((part) => Number.parseInt(part));
const range = `>=${major}.${minor}.0-0 <${major}.${minor + 1}.0-0`;

/** What the changelog has as the date of a version, or nothing where the version is not in it. */
const findDate = ({ name, version }) => {
  const start = `## ${name} ${version} - `;
  const line = changelog.split("\n").find((one) => one.startsWith(start));

  return line?.slice(start.length);
};

for (const { directory, manifest } of packages) {
  const { name } = manifest;
  const { access } = manifest.publishConfig ?? {};
  const { url, directory: from } = manifest.repository ?? {};
  const core = manifest.peerDependencies?.[CORE];
  const date = findDate(manifest);
  const root = path.join(workspace, directory);

  assert(name.startsWith(SCOPE), `${name} is not in the scope ${SCOPE}`);
  assert.equal(manifest.version, shared, `${name} is not at ${shared}`);
  assert.equal(manifest.license, "MIT", `${name} is not under MIT`);
  assert.equal(manifest.sideEffects, false, `${name} may not be tree-shaken`);
  assert.equal(access, "public", `${name} would not be public`);
  assert.equal(url, `git+${REPOSITORY}.git`, `${name} is from elsewhere`);
  assert.equal(from, directory, `${name} is not where it says`);
  assert.equal(manifest.homepage, REPOSITORY, `${name} has another homepage`);
  assert.ok(manifest.bugs?.url, `${name} does not say where to report a bug`);

  assert.equal(
    core,
    name === CORE ? undefined : range,
    `${name} has to work with every ${major}.${minor} of the core`,
  );

  for (const [entry, { types, import: file, ...rest }] of Object.entries(
    manifest.exports,
  )) {
    assert.ok(types && file, `${name} has no types or no code for ${entry}`);
    assert.deepEqual(rest, { default: file }, `${name} is odd at ${entry}`);
  }

  // An agent goes by it to see whether a skill is for the version that is installed.
  for (const skill of globSync("skills/*/SKILL.md", { cwd: root })) {
    const text = readFileSync(path.join(root, skill), "utf8");

    assert(
      text.includes(`library_version: "${shared}"`),
      `${path.join(directory, skill)} is not for ${shared}`,
    );
  }

  assert.match(
    date ?? "",
    /^(?:Unreleased|\d{4}-\d{2}-\d{2})$/,
    `CHANGELOG.md needs "## ${name} ${shared} - " and a date or "Unreleased"`,
  );
}

const { RELEASE_TAG: tag, RELEASE_PRERELEASE, GITHUB_OUTPUT } = process.env;

if (tag === undefined) {
  console.log(`${packages.length} packages are ready to become ${shared}.`);
  process.exit(0);
}

const short = tag.replace(`-v${shared}`, "");
const released = byName.get(`${SCOPE}${short}`);

assert(
  released !== undefined && tag === `${short}-v${shared}`,
  `${tag} is no tag of a package at ${shared}, such as faux-v${shared}`,
);

const { manifest } = released;
const date = findDate(manifest);

assert.notEqual(date, "Unreleased", `${manifest.name} has no date yet`);
assert(new Date(date).getTime() <= Date.now(), `${date} is in the future`);

assert.equal(
  RELEASE_PRERELEASE === "true",
  shared.includes("-"),
  `${shared} and the prerelease mark on GitHub say different things`,
);

if (GITHUB_OUTPUT !== undefined) {
  appendFileSync(GITHUB_OUTPUT, `package=${short}\n`);
}

console.log(`${manifest.name} ${shared} may go out.`);
