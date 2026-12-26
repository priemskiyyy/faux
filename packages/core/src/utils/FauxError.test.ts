import { FauxError } from "src/utils/FauxError";
import { expect, test } from "vitest";

test("it says what it is, what went wrong and why", () => {
  const cause = new Error("before");
  const error = new FauxError({ code: "NO_VALUE", message: "Nobody", cause });

  expect(error).toBeInstanceOf(Error);
  expect(`${error}`).toBe("FauxError: Nobody");
  expect([error.code, error.cause]).toEqual(["NO_VALUE", cause]);
  expect("cause" in new FauxError({ code: "NO_VALUE", message: "" })).toBe(
    false,
  );
});
