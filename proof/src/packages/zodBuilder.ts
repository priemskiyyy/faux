import { zod } from "@priemskiyyy/faux-zod";
import { assertUnreachable } from "src/assertUnreachable";
import { toFields } from "src/packages/toFields";
import type { Builder } from "src/packages/types/Builder";
import type { KindPlan } from "src/packages/types/KindPlan";
import { z } from "zod/v4";

const toId = (id: KindPlan["id"]) => {
  if (id === "text") {
    return z.string();
  }

  if (id === "number") {
    return z.int();
  }

  if (id === "uuid") {
    return z.uuid();
  }

  if (id === "pattern") {
    return z.string().regex(/^[a-z]{2,8}-\d+$/);
  }

  return assertUnreachable(id);
};

const toOptional = (schema: z.ZodType) => schema.optional();

export const zodBuilder: Builder<z.ZodType> = {
  name: "Zod",
  read: zod(),
  id: toId,
  simple: (is, least, most) => {
    if (is === "text") {
      return z.string().min(least).max(most);
    }

    if (is === "number") {
      return z.number().min(least).max(most);
    }

    if (is === "whole") {
      return z.int().min(-most).max(-least);
    }

    if (is === "flag") {
      return z.boolean();
    }

    if (is === "choice") {
      return z.enum(["A", "B", "C"]);
    }

    if (is === "email") {
      return z.email();
    }

    if (is === "date") {
      return z.date();
    }

    if (is === "fixed") {
      return z.literal("X");
    }

    if (is === "pattern") {
      return z.string().regex(/^[a-z]{3}-\d{2,4}$/);
    }

    if (is === "either") {
      const kind = z.enum(["A", "B", "C"]);

      // The second one has all that the first one has.
      return z.union([
        z.object({ kind }),
        z.object({ kind, code: z.string(), note: z.string().optional() }),
      ]);
    }

    if (is === "span") {
      return z
        .object({ from: z.int().min(0).max(9), to: z.int().min(0).max(9) })
        .refine(({ from, to }) => from <= to);
    }

    return assertUnreachable(is);
  },
  list: (of, least, most) => z.array(of).min(least).max(most),
  nullable: (of) => of.nullable(),
  maybe: (of) => of.nullable(),
  set: (of, least, most) => z.set(of).check(z.minSize(least), z.maxSize(most)),
  map: (key, of) => z.map(key, of),
  record: (of) => z.record(z.string(), of),
  pair: (a, b) => z.tuple([a, b]),
  object: (fields) => z.object(toFields(fields, toOptional)),
  classOf: (_, fields) => z.object(toFields(fields, toOptional)),
  open: (fields) => z.looseObject(toFields(fields, toOptional)),
  oneOf: (values) => z.enum(values),
  states: (fields) =>
    z.discriminatedUnion("status", [
      z.object({
        ...toFields(fields, toOptional),
        status: z.literal("ON"),
        light: z.literal("GREEN"),
      }),
      z.object({
        ...toFields(fields, toOptional),
        status: z.literal("OFF"),
        light: z.literal("RED"),
        why: z.string(),
      }),
    ]),
  isRight: (schema, value) => schema.safeParse(value).success,
};
