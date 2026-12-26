import type { Faux, Reader } from "@priemskiyyy/faux";
import { sweep, testReader } from "@priemskiyyy/faux/testing";
import type { Samples, Test } from "@priemskiyyy/faux/testing";
import * as shop from "src/sample/shop";
import { test } from "vitest";
import { z } from "zod";

declare const faux: Faux;
declare const read: Reader;
declare const samples: Samples;
declare const other: Test;

const Numbered = z.object({ id: z.number(), parent: z.string().nullable() });

// Whatever takes a name and a function is a test runner.
sweep({ test, faux, from: shop });
sweep({ test: other, faux, from: [shop, shop] });
testReader({ test, read, samples });

// @ts-expect-error the Faux is missing, and with it all that about says
sweep({ test, from: shop });
// @ts-expect-error a number holds no schemas
sweep({ test, faux, from: 5 });
// @ts-expect-error the samples are missing
testReader({ test, read });
testReader({
  test,
  read,
  // @ts-expect-error the id of a folder is a text [names 'number' 'string']
  samples: { ...samples, Folder: Numbered },
});
