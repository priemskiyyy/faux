import type { Scene } from "@priemskiyyy/faux";
import { assertUnreachable } from "src/assertUnreachable";
import { pick } from "src/model/pick";
import { Customer, Order, Product } from "src/model/shop";
import type { Step } from "src/model/Step";
import type { World } from "src/model/World";

const SCHEMAS = { customer: Customer, product: Product };

const say = (value: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(value).filter(([, one]) => one !== null));

export const play = (
  step: Step,
  { make, share, made }: Scene,
  world: World,
) => {
  if (step.is === "make") {
    return make(SCHEMAS[step.kind], say({ name: step.name }));
  }

  if (step.is === "share") {
    return share(SCHEMAS[step.kind], say({ name: step.name }));
  }

  if (step.is === "rename") {
    const schema = SCHEMAS[step.kind];
    const before = pick(made(schema), step.which);

    if (before === null) {
      return null;
    }

    return make(schema, before, { name: step.name });
  }

  if (step.is === "order") {
    const customer = pick(world.customer, step.customer);
    const product = pick(world.product, step.product);

    return make(
      Order,
      say({
        customer: say({ id: customer?.id ?? null, name: step.name }),
        productId: product?.id ?? null,
        note: step.note,
      }),
    );
  }

  if (step.is === "reorder") {
    const before = pick(made(Order), step.which);
    const customer = pick(world.customer, step.customer);

    if (before === null) {
      return null;
    }

    const said = say({
      customer: say({ id: customer?.id ?? null, name: step.name }),
      note: step.note,
    });

    return make(Order, before, said);
  }

  if (step.is === "break") {
    make.broken(Order);

    return null;
  }

  if (step.is === "fail") {
    try {
      Reflect.apply(make, undefined, [Order, { customer: { name: 5 } }]);
    } catch {
      return null;
    }

    throw new Error("A name that is a number was not refused.");
  }

  return assertUnreachable(step);
};
