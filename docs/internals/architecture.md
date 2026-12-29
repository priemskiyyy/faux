---
description: "How Faux works inside: the shape of a schema, who owns an id, how a value is found, how a rule is met, what is taken back, and the law that proves each promise."
---

# Architecture

You need none of this to use Faux. It is for whoever changes it, and for whoever writes a reader.

## What must stay true

1. What Faux gives is always valid. If it cannot be, it throws and says why.
2. In one version of Faux, the same seed gives the same data, everywhere and always. Nothing reads a clock or `Math.random`. A version that gives other data says so in the changelog.
3. One more field in a schema changes no other field. One more link also makes one more row, so the numbers of the rows after it can move.
4. Readable first: `order-1`, `customer 1`, `person1@example.test`.
5. An id belongs to somebody, and that one is made too.
6. Rather no id than one of somebody who does not exist, wherever the schema allows it.
7. Faux never guesses between two owners. It says that it is unclear.
8. The core knows no schema library and no faker.
9. There is one way to do each thing, and no chaining.
10. The schemas never know about Faux.

Where two of these need different things, the one with the smaller number wins.

## From a schema to a fake

1. A **reader** turns a schema into a `Shape`: an object, a list, a union, a literal, a link or a value. The core reads nothing else, so a new schema library needs no change in it.
2. **Owners** finds out whose each id is, once for all scenes, from what `from` has.
3. **Maker** makes a row, and everybody whom it needs before it.
4. **Filler** fills one row, once. It looks for each value among candidates, and takes the first one that the schema takes.
5. The reader checks the whole row with the real schema. If a rule refuses it, the row is filled again.
6. **Ledger** keeps it. What a failed try has made is taken back.

## Who does what

Each has one job, and all of them are in `packages/core/src/utils/internal`.

| Owner         | Job                                                                                          |
| ------------- | -------------------------------------------------------------------------------------------- |
| `Registry`    | what was said to a `Faux`: the readers, the modules and every `about`. No scene changes it   |
| `View`        | what one scene knows on top of that, such as a schema that nobody exported                   |
| `Owners`      | whose an id is, and why nobody can say it                                                    |
| `createScene` | the functions that a test gets                                                               |
| `Maker`       | the fakes of one scene, how often one is tried, and what a call leaves behind when it fails  |
| `Filler`      | one try of one fake, from the outside to the inside                                          |
| `Links`       | whom a fake belongs to: a shared one, one who is being made, one who is there, or a new one  |
| `Judge`       | which member of a union can hold what was said, and which field nobody knows                 |
| `Situation`   | one place of a fake: its path, its seed, and what holds there                                |
| `Budget`      | how many tries one call has                                                                  |
| `Experience`  | what met a rule in the lists of one row, so that the next hundred lines do not start at zero |
| `Ledger`      | every version of every row, and the way back                                                 |

## Shapes

**Each shape has a `key`, and the same schema has the same key wherever it is used.** That is how an id finds its owner. `.describe()` and `.meta()` keep the key, because they change no value. One more rule makes another one. In Effect a brand is the key.

**Inside, everything is plain.** A set is a list there, a map is a list of pairs, an option is a list of one or of none, and an instance of a class is its fields. The `wrap` of a shape says how the real thing is made and taken apart. So a rule, a function of yours and a test only see real ones, and the core knows no `Set` and no class.

**A rule belongs to the shape that it is about.** A rule on a union goes to its members. Where only the whole knew it, the whole was made again and again.

## Seeds

A value has no running counter. Its seed is the seed of the scene, the kind, the number of the fake, the path of the field and the try. Whether something optional is there has a seed of its own. So a new field cannot move another one, and a later version of a row uses up no number.

## Candidates before chance

For each value, where no clue is followed, in this order:

1. what was said by hand
2. in `smallest` and `largest`, the limits of the schema
3. what `about` says that a good one looks like
4. in some later tries, what was said of the fields next to it
5. what the `values` of the setup offer, such as Faker
6. what can be read, such as `customer 1`
7. what the reader makes from the seed

The first one that the schema takes wins. What was said by hand never gives way. A wrong value there is an error.

## How a rule is met

Nobody can read a rule in code. Faux only learns that the row was refused, and tries again.

- **First by chance, 25 times**, or once for each value of the longest enum. The first try is the usual one. After it, they take turns. In every second one each field goes its own way, for "it starts before it ends". In between, the texts are written alike, and then everything is, for "the password again".
- **Then with clues.** A clue is a likely reason: right after or right before a field next to it, the sum of a list, how many are in it, or one of a list. Two of them can go into one try.
- **Then with a clue about somebody else**, for a rule between an order and its customer. Only somebody who came for this row may be asked for. Whoever was there before never changes.
- **At the end, what the rule does not mention goes back** to what it was in the first try. So `smallest` stays small in everything else.

Chance goes first on purpose. If clues came in between, one more field in a schema would change the others. Only in a list where clues have met the same rule four times, and chance never has, do they go first for the lines after that.

One call has 2,000 tries in vain, and 1,000 more for clues. A part that stays gives its tries back, so the last of 150 lines has as many as the first one. Without one limit for all, tries inside of tries would never end.

## An end

Whoever is being made cannot be linked again. A schema can be inside of itself twice, once in `largest` and never in `smallest`. After a chain of six, somebody who is there already is good enough. Below that, something is left out, `null` or empty, where the schema allows it. Where it does not, Faux says so.

## Taking back

Every try can fail, and a function of yours is shown a preview. Neither may leave anything behind. So the ledger has a journal, and goes back to a mark. A counter or a shared row that is kept elsewhere has to go back with it, through the same journal.

**One call either stays as a whole or not at all**, also `make.many`, `make.every` and `share`.

## Part and row

An order shows `customer: { id, name }`. That is a part, and the customer is the row.

- What is said of a part is said of its row, wherever the row has such a field.
- A part that is stricter than its row gets a row that is like it.
- What a person said by hand wins over what is worked out, and that wins over what a part needs.
- An earlier version is only a wish. From the fourth try on, some of its fields give way in each one.
- The same one looks the same in all places, also when only the last place needs a name.
- `customerId` and `customer` next to each other are the same one, now and in every later version. The words in their names say so. `fromId` and `toId` may be the same one, but only by chance, so a later version changes one of them alone.
- Where one of the two says that nobody is there, with `null`, an empty option or a word such as `"unassigned"`, so does the other one, if it can. An optional one may still be missing next to somebody who is there.
- Whoever cannot be there any more is replaced, and every row that shows them gets a new version. So does a row that shows somebody as they were, also where something was only taken away from them.

## Known limits

- `customerIds` and `customers` are two lists, and nobody says that they are about the same ones.
- An id with a brand behind `Schema.suspend` leads to nobody, because Effect does not keep the brand there.
- An id further inside than the part, as in `info.customerId` and `customer`, is that of somebody else where the first one has less than the part needs, such as no name.
- Where only a rule in code of the part refuses somebody whose id you said, the part is one of somebody else.
- Where two need each other, `make.smallest` can have something optional, because the other one shows it.
- Where two rules in code, of a row and of its part, leave few values, the part can still say something else than its row. Each of them is valid then. That was so in 4 of 880 random packages.
- Two whole numbers that depend on each other are only met by chance, such as `net` and `tax` that make `total`. So is a third hard rule in one object. `about` helps with both.
- A field that only one side of an intersection names does not learn the limits of the other side, if that one is open.
- A union inside of another union is not narrowed by its type.

## What proves it

| Promise                                                                                 | Proven in                                                       |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| a fake is valid, also the smallest and the largest one, and `broken` is broken          | `proof/src/packages/valid.property.test.ts`                     |
| the same seed gives the same, and one more field changes no other                       | `proof/src/packages/stable.property.test.ts`                    |
| each id leads to somebody, nobody is made twice, and a database takes the rows in order | `proof/src/packages/links.property.test.ts`                     |
| an id and the part next to it are the same one, also later                              | `proof/src/packages/bonds.property.test.ts`                     |
| what may be absent is absent sometimes, and always in the smallest one                  | `proof/src/packages/choice.property.test.ts`                    |
| what you say is there, and the same one a moment later differs only in that             | `proof/src/packages/said.property.test.ts`                      |
| a part may know fewer states than its row                                               | `proof/src/packages/states.property.test.ts`                    |
| a scene remembers what it should                                                        | `proof/src/model`, random histories against a plain map         |
| wrong use does not compile, and the message says what is right                          | `proof/src/contracts` and `proof/contracts.messages.txt`        |
| the kinds of Zod and Effect are all read                                                | the `kinds.fixture.ts` of each reader, complete or no compiling |
| a check would notice if one of these broke                                              | `scripts/mutations`, one planted mistake at a time              |
| types stay fast                                                                         | `pnpm test:scale`, which counts instantiations and no seconds   |

The random packages have two to nine kinds that belong together. `pnpm check` asks 25 for each law and library, and the nightly run 1,000 with a new seed.

## Decisions

- **The core has no dependency.** It takes about 23 KB compressed and never ships to a user. The types know [Standard Schema](https://standardschema.dev), so `make` infers from any library that has it.
- **Faux throws where it is used wrongly, and where nothing meets a schema.** It is a `FauxError` with a code, and the message names what to do.
- **What else exists has to be passed in, as `from`.** An order holds an id, and nothing in it points to a customer. Only with both in view can Faux see that they belong together. Without it, an id leads nowhere.
- **An id that you write by hand makes nobody**, because a test about a missing customer needs a way to say so. A part that you write by hand does make them.
- **`about` stands next to the fakes** and never in the schemas, because code that ships must not know about tests.
- **Something optional is left out, and never `undefined`.** `Object.keys` can tell the two apart.
- **A name fits who has it.** A project stays `project 1` with Faker, too, because a person's name on it looks like a mistake.
- **The oldest and the newest version of each library run in every check**, because a reader looks at the insides of a schema.
