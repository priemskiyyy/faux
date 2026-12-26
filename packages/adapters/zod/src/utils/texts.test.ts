import { Faux } from "@priemskiyyy/faux";
import { zod } from "src/utils/zod";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const createMake = (shape: Record<string, z.ZodType>) => {
  const Row = z.object({ id: z.string(), ...shape });
  const { make } = new Faux({ read: zod(), from: { Row } }).scene();

  return { make, Row };
};

const list = (name: string, it: z.ZodType) => {
  const { make, Row } = createMake({ [name]: it });

  return make
    .many(Row, 3)
    .map((row) => Object.entries(row).find(([one]) => one === name)?.[1]);
};

describe("a short text still says which one it is", () => {
  const Slug = z
    .string()
    .min(3)
    .max(50)
    .regex(/^[a-z0-9-]+$/);

  const cases: Record<string, [string, z.ZodType, string[]]> = {
    "a slug with a least length": [
      "slug",
      Slug,
      ["slug-1", "slug-2", "slug-3"],
    ],
    "a long slug": [
      "slug",
      Slug.min(12),
      ["slug-slug-s1", "slug-slug-s2", "slug-slug-s3"],
    ],
    "one between three and five": [
      "username",
      z.string().min(3).max(5),
      ["user1", "user2", "user3"],
    ],
    "one of eight": [
      "username",
      z.string().length(8),
      ["usernam1", "usernam2", "usernam3"],
    ],
  };

  for (const [name, [field, it, values]] of Object.entries(cases)) {
    test(name, () => {
      expect(list(field, it)).toEqual(values);
    });
  }
});

describe("a text that is rewritten is one that comes out", () => {
  const cases = {
    upper: z.string().toUpperCase().length(3),
    lower: z.string().toLowerCase().max(40),
    trimmed: z.string().trim().min(2).max(40),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      const { make, Row } = createMake({ it });

      for (const row of [make(Row), make.smallest(Row), make.largest(Row)]) {
        const { it: text } = z.object({ it: z.string() }).parse(row);

        expect(it.parse(text)).toBe(text);
      }
    });
  }
});

describe("an address with rules of its own", () => {
  const cases = {
    "a host": z.url({ hostname: /^example\.com$/ }),
    "a protocol": z.url({ protocol: /^wss?$/ }),
    "a start": z.url().startsWith("https://"),
    "a start with a host": z.url().startsWith("https://cdn.example.com/"),
    "an end": z.url().endsWith(".png"),
    "a host in it": z.url().includes("github.com"),
    "a pattern for the end": z.url().regex(/\.(?:png|jpg)$/),
    "an email of a company": z.email().regex(/@acme\.com$/),
    "an email with an end": z.email().endsWith("@acme.com"),
    "a password": z
      .string()
      .min(8)
      .regex(/[A-Z]/)
      .regex(/[a-z]/)
      .regex(/\d/)
      .regex(/[^A-Z0-9]/i),
    "a short email": z.email().max(10),
    "a moment without seconds": z.iso.datetime({ precision: -1 }),
    "a moment to the last part": z.iso.datetime({ precision: 6 }),
    "two that are in it": z.string().includes("foo").includes("bar"),
  };

  for (const [name, it] of Object.entries(cases)) {
    test(name, () => {
      const values = list("it", it);

      expect(values.map((one) => it.safeParse(one).success)).toEqual([
        true,
        true,
        true,
      ]);

      expect(new Set(values).size).toBe(3);
    });
  }

  test("and has a host that anybody can read", () => {
    expect(list("it", cases["a start"])[0]).toBe("https://example.test/1");
  });
});

describe("a uuid says whose it is", () => {
  const Visit = z.object({
    id: z.uuid(),
    patientId: z.uuid(),
    doctorId: z.guid(),
    trace: z.uuidv7(),
  });

  const Doctor = z.object({ id: z.uuid() });

  const faux = new Faux({ read: zod(), from: { Visit, Doctor } });

  test("another one for every field and every kind", () => {
    const { make } = faux.scene();
    const visit = make(Visit);

    const all = [
      visit.id,
      visit.patientId,
      visit.doctorId,
      visit.trace,
      make(Doctor).id,
    ];

    expect(new Set(all.map((id) => id.slice(0, 8))).size).toBe(all.length);
    expect(Visit.parse(visit)).toEqual(visit);

    for (const id of all) {
      expect(id).toMatch(/^[0-9a-f]{8}-0000-[47]000-8000-000000000001$/);
    }
  });

  test("and so does an id that has to be shorter", () => {
    const Order = z.object({ id: z.cuid2() });
    const Customer = z.object({ id: z.string().regex(/^[A-Z]+-\d+$/) });
    const from = { Order, Customer };
    const { make } = new Faux({ read: zod(), from }).scene();

    expect(make(Order).id).toBe("order1");
    expect(make(Customer).id).toBe("CUSTOMER-1");
  });

  test("the same start for every one of a kind", () => {
    const starts = faux
      .scene({ seed: 7 })
      .make.many(Visit, 5)
      .map(({ id }) => id.slice(0, 8));

    expect(new Set(starts)).toEqual(
      new Set([faux.scene().make(Visit).id.slice(0, 8)]),
    );
  });
});

test("a file does not know what time it is", () => {
  if (typeof File === "undefined") {
    return;
  }

  const Upload = z.object({ id: z.string(), it: z.file() });
  const { make } = new Faux({ read: zod(), from: { Upload } }).scene();

  expect(make.many(Upload, 3).map(({ it }) => it.lastModified)).toEqual([
    Date.UTC(2026, 0, 2, 9),
    Date.UTC(2026, 0, 3, 9),
    Date.UTC(2026, 0, 4, 9),
  ]);
});
