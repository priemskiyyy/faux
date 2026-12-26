import { given } from "src/contracts/given.fixture";
import { z } from "zod/v4";

const { make } = given;
const { json } = z;

const Event = z.object({
  id: z.string(),
  payload: json(),
  tags: z.array(z.string()),
  pair: z.tuple([z.string(), z.number()]),
  words: z.set(z.string()),
  sizes: z.record(z.string(), z.number()),
});

make(Event, { payload: { a: [1, { b: null }] } });
make(Event, { payload: [] }, ({ payload }) => ({ payload }));
make(Event, { tags: ["a"], pair: ["a", 1] });
make(Event, ({ tags, pair }) => ({ tags, pair }));
make(Event, { words: new Set(["a"]), sizes: { a: 1 } });

// @ts-expect-error a number is no tag
make(Event, { tags: [1] });
// @ts-expect-error one is missing
make(Event, { pair: ["a"] });
// @ts-expect-error nothing that JSON can say
make(Event, { payload: { a: [new Date()] } });
// @ts-expect-error a list is no set
make(Event, { words: ["a"] });
// @ts-expect-error a list is no record
make(Event, { sizes: [1] });
