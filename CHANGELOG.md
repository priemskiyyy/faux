# Changelog

## @priemskiyyy/faux 0.1.3 - 2026-12-31

- A plain object of another JavaScript realm is a plain object. A test in Jest runs in a realm of its own, so what `await response.json()` and `structuredClone()` give there comes from another one. `make` threw `REFUSED` for such a part. A whole copy of a made customer did not throw, but `customerId` next to it was the id of somebody else. A finished app never has fakes, so only tests are affected.
- A Date, a Set and a Map of another realm are refused as before, because Zod and Effect take only their own.

## @priemskiyyy/faux-zod 0.1.3 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-effect 0.1.3 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-faker 0.1.3 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux 0.1.2 - 2026-12-31

- Each `make.broken` has as many tries as every other call. Before, it went on with what the calls before it had left. After some of them in one scene, it could throw `REFUSED` where nothing was wrong, or give other values than the first one did. So the same seed can give other ones there now.
- What you change in place in a made row, such as a tag that you add to its set, also counts after a `make.broken` that showed this row. Before, the next one that you made showed the row as it was.

## @priemskiyyy/faux-zod 0.1.2 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-effect 0.1.2 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-faker 0.1.2 - 2026-12-31

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux 0.1.1 - 2026-12-30

- With Effect, `customerId` in a `Schema.Option` or a `Schema.Redacted` stays the id of the `customer` next to it, also when a later version has to show somebody else. Such an id is now filled after the parts next to it, as every other id was before. So the same seed can give other rows, or the same ones in another order, where a schema has such an id. With Zod this is only so for a `z.set()` of at most one id.
- A row that shows somebody gets a new version, too, when something was only taken away from them. Before, a shop still had the note of a product that has none any more, while the sale that shows the shop had it right.

## @priemskiyyy/faux-zod 0.1.1 - 2026-12-30

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-effect 0.1.1 - 2026-12-30

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux-faker 0.1.1 - 2026-12-30

- Nothing new here. All packages have the same version.

## @priemskiyyy/faux 0.1.0 - 2026-12-28

- `make`, `make.many`, `make.every`, `make.smallest`, `make.largest`, `make.broken`, `share` and `made`, in a scene for each test. What you say decides the type: `make(Order, { status: "PAID" }).receipt` compiles.
- `about` for what a schema cannot say, `explain` and `unclear` for whose an id is, and `FauxError` with a `code` to branch on.
- `customerId` and `customer` next to each other are the same one, also when a later version changes only one of them.
- Ids in a `Set`, a `Map`, a record, an `Option` or a class are real ones, too. An open object takes what you say under any name.
- Rules over several fields are met by trying what is close to the other ones: the same, right after, right before, the sum of a list, how many are in it, or one out of it.
- `@priemskiyyy/faux/testing`: `sweep` for every schema of a package, and `testReader` for a reader of your own.
- A skill for coding agents, `make-test-data`.

## @priemskiyyy/faux-zod 0.1.0 - 2026-12-28

- The reader for Zod 4, from 3.25.76 on, and Zod Mini.

## @priemskiyyy/faux-effect 0.1.0 - 2026-12-28

- The reader for Effect 4, from 4.1.4 on.

## @priemskiyyy/faux-faker 0.1.0 - 2026-12-28

- Real looking values from the Faker you pass in, in its language. A name fits who has it.
