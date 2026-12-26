import { assertUnreachable } from "src/assertUnreachable";
import type { Kind } from "src/model/Kind";
import { pick } from "src/model/pick";
import type { Step } from "src/model/Step";
import type { World } from "src/model/World";

type Prediction = { world: World; result: unknown };

const put = <One extends { id: string }>(all: One[], one: One) => {
  const at = all.findIndex(({ id }) => id === one.id);

  if (at === -1) {
    return [...all, one];
  }

  return [...all.slice(0, at), one, ...all.slice(at + 1)];
};

/** A new one. Its number is in its id, and in every text that nobody said. */
const create = (kind: Kind, world: World, name: string | null) => {
  const number = world[kind].length + 1;

  return { id: `${kind}-${number}`, name: name ?? `${kind} ${number}` };
};

const findOrCreate = (
  kind: Kind,
  world: World,
  { which, name }: { which: number | null; name: string | null },
) => {
  const said = pick(world[kind], which);

  if (said !== null) {
    return { ...said, name: name ?? said.name };
  }

  const shared = world[kind].find(({ id }) => id === world.shared[kind]);

  // Saying anything of them means somebody new, also with the name of the shared one.
  if (shared === undefined || name !== null) {
    return create(kind, world, name);
  }

  return shared;
};

const predictOrder = (
  {
    customer: which,
    name,
    product: what,
    note,
  }: Extract<Step, { is: "order" }>,
  world: World,
): Prediction => {
  const customer = findOrCreate("customer", world, { which, name });
  const product = findOrCreate("product", world, { which: what, name: null });
  const number = world.order.length + 1;

  const order = {
    id: `order-${number}`,
    customer,
    productId: product.id,
    note: note ?? `note ${number}`,
  };

  return {
    world: {
      ...world,
      customer: put(world.customer, customer),
      product: put(world.product, product),
      order: put(world.order, order),
    },
    result: order,
  };
};

const predictReorder = (
  { which, customer: whose, name, note }: Extract<Step, { is: "reorder" }>,
  world: World,
): Prediction => {
  const before = pick(world.order, which);

  if (before === null) {
    return { world, result: null };
  }

  // Whoever it was may have another name by now.
  const same = world.customer.find(({ id }) => id === before.customer.id);
  const known = pick(world.customer, whose) ?? same ?? before.customer;
  const customer = { ...known, name: name ?? known.name };
  const order = { ...before, customer, note: note ?? before.note };

  return {
    world: {
      ...world,
      customer: put(world.customer, customer),
      order: put(world.order, order),
    },
    result: order,
  };
};

export const predict = (step: Step, world: World): Prediction => {
  if (step.is === "make" || step.is === "share") {
    const { kind, name } = step;
    const one = create(kind, world, name);
    const shared = { ...world.shared };

    if (step.is === "share") {
      shared[kind] = one.id;
    }

    return {
      world: { ...world, [kind]: put(world[kind], one), shared },
      result: one,
    };
  }

  if (step.is === "rename") {
    const { kind, which, name } = step;
    const before = pick(world[kind], which);

    if (before === null) {
      return { world, result: null };
    }

    const one = { ...before, name };

    return { world: { ...world, [kind]: put(world[kind], one) }, result: one };
  }

  if (step.is === "order") {
    return predictOrder(step, world);
  }

  if (step.is === "reorder") {
    return predictReorder(step, world);
  }

  if (step.is === "break" || step.is === "fail") {
    return { world, result: null };
  }

  return assertUnreachable(step);
};
