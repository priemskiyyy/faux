import fc from "fast-check";
import type { Step } from "src/model/Step";

const kind = fc.constantFrom("customer", "product");
const name = fc.constantFrom("Ada", "Bob", "Zoe");
const which = fc.nat({ max: 5 });
const maybeName = fc.option(name);
const maybeWhich = fc.option(which);
const note = fc.option(fc.constantFrom("call first", "leave it"));

const order = fc.record({
  is: fc.constant("order"),
  customer: maybeWhich,
  name: maybeName,
  product: maybeWhich,
  note,
});

const reorder = fc.record({
  is: fc.constant("reorder"),
  which,
  customer: maybeWhich,
  name: maybeName,
  note,
});

const step: fc.Arbitrary<Step> = fc.oneof(
  fc.record({ is: fc.constant("make"), kind, name: maybeName }),
  fc.record({ is: fc.constant("share"), kind, name: maybeName }),
  fc.record({ is: fc.constant("rename"), kind, which, name }),
  { weight: 3, arbitrary: order },
  { weight: 3, arbitrary: reorder },
  fc.constantFrom({ is: "break" }, { is: "fail" }),
);

export const steps = fc.array(step, {
  minLength: 1,
  maxLength: 12,
  size: "max",
});
