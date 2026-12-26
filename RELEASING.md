# Releasing the packages

All packages have the same version, and a release each. One workflow publishes them. A push or a pull request publishes nothing.

The tag of a release is `<package>-v<version>`, without the scope: `faux-v0.1.0`, `faux-zod-v0.1.0`. A version with a hyphen, such as `0.2.0-rc.0`, is a prerelease.

When somebody publishes a release on GitHub, `.github/workflows/publish.yml` does this:

1. It checks that the commit is on `main`, and asks `scripts/verify-release.mjs` whether the tag, the version, the date in `CHANGELOG.md` and the prerelease mark fit together.
2. It runs `pnpm check` on both versions of Node, packs every package, installs the files into an empty app and uses them there.
3. In the `npm` environment it checks that the core is on the registry, compares the checksum, and publishes **the file that was used in step 2**. It has no token: npm trusts the workflow itself. A prerelease gets the tag `next`, everything else gets `latest`.

Publish `faux` first. The other three do not install without it.

## Prepare a release

1. Give all packages the new version, also in the `library_version` of the skill. A new minor also needs a new range for the core in the adapters. Give `CHANGELOG.md` a heading for each: `## @priemskiyyy/<name> <version> - <date>`. `Unreleased` in place of the date is fine until the release. `pnpm verify:release` says what you forgot.
2. Run `pnpm check` and `pnpm test:mutation`. Both need no network.
3. Ask whether one package may go out: `RELEASE_TAG=faux-v0.1.0 pnpm verify:release`.
4. Merge into `main`, and wait for its checks.
5. Create a GitHub release for each package, the core first, and approve each in the `npm` environment.

A version that is out is never used again. A repair is a new one.

## The first release

npm trusts a workflow only for a package that is already there. So the first version of each package goes out by hand:

1. Make the repository public. npm refuses to say where a package is from while its repository is private, and every package links to the docs.
2. Follow [the settings](.github/REPOSITORY_SETUP.md), above all the `npm` environment with somebody who has to approve.
3. Give the headings in `CHANGELOG.md` their date, and take out its line that nothing has been published.
4. Run `pnpm check`. It leaves each package in `.artifacts/release/<name>`, next to its checksum.
5. Publish these files:

```sh
npm login

for name in faux faux-zod faux-effect faux-faker; do
  (cd ".artifacts/release/$name" \
    && shasum -a 256 -c SHA256SUMS \
    && npm publish ./*.tgz --access public)
done
```

6. Tell npm to trust the workflow, and nobody without a second factor. `npm trust` needs npm 11.15 or later:

```sh
for name in faux faux-zod faux-effect faux-faker; do
  npm trust github "@priemskiyyy/$name" --file publish.yml --repository priemskiyyy/faux --environment npm --allow-publish
  npm access set mfa=publish "@priemskiyyy/$name"
done
```

7. Push a tag for each, such as `faux-v0.1.0`. Do not create a GitHub release for this version, because that would publish it again.

The workflow has never run on GitHub. Its commands and the steps above were tried with a registry on one machine: the first version, a prerelease, an adapter before its core, and an app that installs them. Only `npm trust` and the provenance cannot be tried there. So make a small second version, such as `0.1.1`, before you need one.

## When something went wrong

- **A bad version is out.** Do not unpublish it, because that breaks everybody who has it. Publish a repair, and say so: `npm deprecate "@priemskiyyy/faux@0.1.0" "Use 0.1.1."`
- **`latest` is a bad version.** Point it at the one before: `npm dist-tag add @priemskiyyy/faux@0.1.0 latest`.
- **Only some of the packages are out.** Each is a release of its own, so go on with the next one.
