# Contributing

Use Node 22.18, 24.11 or 26 and the pnpm version in `package.json`. Run `pnpm install --frozen-lockfile`, then `pnpm check` before you submit a change, and read its output. Read [the architecture](docs/internals/architecture.md) first: it says what must stay true, how Faux works, and what was decided.

## Layout

| Folder                    | Holds                                                                     |
| ------------------------- | ------------------------------------------------------------------------- |
| `packages/core/src/types` | public types, one per file. What nobody outside may see is in `internal/` |
| `packages/core/src/utils` | public functions and classes, one per file                                |
| `packages/core/skills`    | the skill for coding agents. It ships with the package                    |
| `packages/adapters`       | the readers of Zod and Effect, and the values of Faker                    |
| `proof/src`               | what a person expects, one sentence each, on the real Zod and Effect      |
| `proof/src/contracts`     | what must not compile, by topic                                           |
| `proof/src/packages`      | random packages of connected schemas, against what must stay true         |
| `proof/src/model`         | random histories of a scene, against a plain map of what should be there  |
| `proof/src/docs`          | what a sample of the docs may use without saying where it is from         |
| `docs`                    | the docs. Every sample is compiled and run                                |
| `scripts`                 | the checks of the repository                                              |

Imports inside a package start with `src/`. Package roots list their exports one by one, and no other file re-exports anything.

## The checks

`pnpm check` runs all of these. Each one also runs alone.

| Command                | Fails when                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| `pnpm lint:typescript` | something does not compile, on TypeScript 6 or 7                                                  |
| `pnpm lint:eslint`     | the style is broken. Every message names the alternative                                          |
| `pnpm test:lint`       | a lint rule stopped working, or has no probe that it must refuse                                  |
| `pnpm lint:words`      | an em dash, an emoji or a generated-by line got in                                                |
| `pnpm lint:skills`     | the skill does not have the form that TanStack Intent expects                                     |
| `pnpm test:contracts`  | a mistake compiles, is refused for another reason, or gets another message than the one on record |
| `pnpm test:any`        | a name, a written type or the answer of a function is `any`, also if nobody wrote it              |
| `pnpm test:scale`      | 500 connected schemas cost the compiler more than the limit                                       |
| `pnpm test:unit`       | a test fails, on the newest or the oldest Zod and Effect                                          |
| `pnpm verify:docs`     | a sample of a page does not compile, does not run, or does not give what it promises              |
| `pnpm build:docs`      | the site cannot be built, or a link in it is dead. `pnpm dev:docs` shows it while you write       |
| `pnpm lint:prettier`   | a file is not formatted. `pnpm format` does it                                                    |
| `pnpm test:package`    | a package cannot be built, packed, installed and used                                             |
| `pnpm verify:release`  | a version, a peer range or a heading of the changelog does not fit the others                     |

`pnpm test:mutation` is not part of it. It plants a mistake at a time and asks whether a test notices. It runs every night, next to many more random packages. `pnpm test:mutation tree` plants only those that say "tree".

`pnpm check` always asks the same 25 random packages for each law, so that it says the same twice. After a change in the core, ask others, too. That takes about three minutes:

```sh
FAUX_PACKAGES=250 FAUX_SEED=$RANDOM pnpm vitest run --project newest proof/src/packages
```

## A failure of a random package

The message has the smallest package that fails, and the seed that repeats it: `FAUX_SEED=5 pnpm vitest run --project newest proof/src/packages`. Write that package down as a test with one sentence, then repair it.

## Tests

Write the test first, and watch it fail once. A check that was never seen failing proves nothing: break the code on purpose, see which test notices, and add the mistake to `scripts/mutations`.

A contract is a `@ts-expect-error` with a reason, on the line above the mistake. After a change, run `pnpm test:contracts --update` and **read** the difference in `proof/contracts.messages.txt`. It is what somebody will read at night.

## Samples in the docs

A sample is a module of its own. `scripts/snippets.mjs` says what a fence can do: promise a value with `// => "order-1"`, show an answer, throw an error with its message, or be refused by the compiler, with what it says. Names such as `Order` and `make` come from `proof/src/docs`.

## Code

ESLint enforces every rule that it can check. What it cannot:

- One line of comment, and only for what is not obvious. A public export has one or two sentences that explain the contract, and an `@example`.
- Close every union with `assertUnreachable` or a table with `satisfies`.
- Only wrong use throws, as a `FauxError` with a code, and its message says what to do.
- Fields that belong together are an object: `order: { id, name }`, never `orderId`.
- The core has no dependency, and knows no schema library.
- **Open an issue before you change a public name or type.**

## Words

Short sentences, plain words. No em dashes, no emojis, no generated-by lines, in code, documentation and commit messages. Say plainly what was not verified.
