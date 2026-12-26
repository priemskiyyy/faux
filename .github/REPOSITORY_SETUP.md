# Repository setup

What the files of this repository cannot switch on by themselves.

- **`npm` environment** with a required reviewer. Without it, GitHub creates one at the first release, and nobody is asked. See [RELEASING.md](../RELEASING.md).
- **Pages** with GitHub Actions as the source, once the repository is public. Then run the `docs` workflow once by hand. The site is at https://priemskiyyy.github.io/faux/.
- **Private vulnerability reporting** in the security settings. [SECURITY.md](../SECURITY.md) sends reports there.
- **A rule for `main`** that asks for the two checks `check (node 22.18.0)` and `check (node 24)`, once they have run.
- **About**: "Fake data from the schemas you already have", and the topics `fake-data`, `test-data`, `fixtures`, `typescript`, `zod`, `effect`, `faker`, `standard-schema`.
