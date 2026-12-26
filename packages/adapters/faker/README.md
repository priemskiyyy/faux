# @priemskiyyy/faux-faker

Real looking names, cities and texts for [Faux](https://github.com/priemskiyyy/faux/blob/main/README.md), from the [Faker](https://fakerjs.dev) that you pass in. For stories, screenshots and demos. In a test, `customer 1` is easier to read.

```sh
pnpm add -D @priemskiyyy/faux @priemskiyyy/faux-faker @faker-js/faker
```

```ts
import { faker as sdk } from "@faker-js/faker/locale/de";
import * as schemas from "@acme/schemas";
import { Faux } from "@priemskiyyy/faux";
import { faker } from "@priemskiyyy/faux-faker";
import { zod } from "@priemskiyyy/faux-zod";

const faux = new Faux({
  read: zod(),
  from: schemas,
  values: [faker({ sdk })],
});

const { make } = faux.scene();

make(Customer).name; // => "Darleen Geiger"
make(Workspace).name; // => "Dietrich-Jakobs"
```

It looks at the format of a field first, then at its name: `name`, `firstName`, `lastName`, `email`, `phone`, `city`, `street`, `country`, `zip`, `company`, `product`, `title`, `text`, `image` and `photo`. A `name` fits who has it: a customer or an author is called like a person, a workspace like a company, and everything else stays as it is, such as `project 1` or `depot 1`. What it does not know, Faux writes itself.

Pass in one language, such as `@faker-js/faker/locale/de`: the whole Faker brings all of them. The same seed gives the same names, and another version of Faker can give others.
