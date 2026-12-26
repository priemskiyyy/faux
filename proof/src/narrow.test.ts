import { createShop } from "src/sample/createShop";
import { Order } from "src/sample/shop";
import { expect, test } from "vitest";

const faux = createShop();

/** Each of these compiles because of what is said, so it has to be true, whatever the seed. */
const forEverySeed = (
  check: (scene: ReturnType<typeof faux.scene>) => void,
) => {
  for (let seed = 0; seed < 50; seed += 1) {
    check(faux.scene({ seed }));
  }
};

test("whoever says that it is paid reads the receipt", () => {
  forEverySeed(({ make, share }) => {
    const paid = [
      make(Order, { status: "PAID" }),
      make(Order, { note: "x" }, { status: "PAID", lines: [{}, {}] }),
      make.smallest(Order, { status: "PAID" }),
      make.largest(Order, { status: "PAID" }),
      share(Order, { status: "PAID" }),
      ...make.many(Order, 2, { status: "PAID" }),
    ];

    for (const { status, receipt } of paid) {
      expect(status).toBe("PAID");
      expect(receipt.number).toEqual(expect.any(String));
    }
  });
});

test("whoever says a field that only one of them has gets that one", () => {
  forEverySeed(({ make }) => {
    const receipt = { number: "1" };
    const open = make(Order, { status: "OPEN" });

    expect(make(Order, { receipt }).status).toBe("PAID");
    expect(make(Order, open, { receipt }).status).toBe("PAID");
  });
});

test("the same order in its next state has what that state has", () => {
  forEverySeed(({ make }) => {
    const open = make(Order, { status: "OPEN" });
    const paid = make(Order, open, { status: "PAID" });
    const refunded = make(Order, paid, { status: "REFUNDED" });

    expect(paid.receipt.number).toEqual(expect.any(String));
    expect(["BROKEN", "LATE"]).toContain(refunded.refund.reason);
    expect(refunded).not.toHaveProperty("receipt");
  });
});
