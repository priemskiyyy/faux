import type { Explained } from "src/types/Explained";
import type { ListShape } from "src/types/internal/ListShape";
import type { Trace } from "src/types/internal/Trace";
import type { Shape } from "src/types/Shape";
import { findOwnerOfKey } from "src/utils/internal/findOwnerOfKey";
import { isOneThing } from "src/utils/internal/isOneThing";
import type { View } from "src/utils/internal/View";

type Spot = {
  shape: Shape;
  name: string;
  path: string;
  /** What `about` said of the union around it. */
  links: Map<string, unknown>;
  /** What is around it. One that holds itself has said everything by then. */
  around: unknown[];
};

const NOTHING = new Map<string, unknown>();

export const explain = (view: View, schema: unknown): Explained[] => {
  const found = new Map<string, Explained>();

  const say = (path: string, { owner, because }: Trace) => {
    if (owner !== null) {
      // A subject can be a customer or a team, and then it leads to both.
      found.set(`${path} to ${owner.name}`, {
        field: path,
        to: owner.name,
        because,
      });

      return;
    }

    // `links` takes one field, and no list of plain ids.
    const advice = path.endsWith("]")
      ? "Use the id schema of its owner here"
      : "Say whose id it is with about";

    found.set(path, {
      field: path,
      to: null,
      because: `${because}. ${advice}`,
    });
  };

  const visit = (spot: Spot) => {
    const { shape, name, path, around } = spot;

    if (around.includes(shape.key)) {
      return;
    }

    const trace =
      path === "" ? null : (view.trace(shape, name) ?? view.getDoubt(shape));

    if (trace !== null) {
      say(path, trace);

      return;
    }

    const inner = {
      name,
      path,
      links: new Map([
        ...spot.links,
        ...(view.getKnown(shape)?.links ?? NOTHING),
      ]),
      around: [...around, shape.key],
    };

    if (shape.is === "list") {
      visitItems(shape, inner);
    }

    if (shape.is === "union") {
      for (const one of shape.of) {
        visit({ ...inner, shape: one });
      }
    }

    if (shape.is === "object") {
      visitFields(shape, inner);
    }
  };

  const visitItems = (shape: ListShape, spot: Omit<Spot, "shape">) => {
    const { name, path } = spot;
    const inner = { ...spot, links: NOTHING };
    const { each = [], of } = shape;
    const [key, ...others] = each;

    if (key === undefined || !isOneThing(shape)) {
      const at = isOneThing(shape) ? path : `${path}[]`;

      for (const one of [...each, of]) {
        visit({ ...inner, shape: one, path: at });
      }

      return;
    }

    const at = path.replace(/\[\]$/, "[key]");
    const owner = findOwnerOfKey(view, shape, name);

    if (owner === null) {
      visit({ ...inner, shape: key, path: at });
    } else {
      say(at, { owner, because: "it is the id of who stands there" });
    }

    for (const one of others) {
      visit({ ...inner, shape: one });
    }
  };

  const visitFields = (
    { fields }: Extract<Shape, { is: "object" }>,
    { path, links, around }: Omit<Spot, "shape">,
  ) => {
    for (const { name, shape } of fields) {
      const at = path === "" ? name : `${path}.${name}`;
      const link = links.get(name);

      if (link !== undefined) {
        say(at, {
          owner: view.getKind(link),
          because: "you said so with about",
        });
      } else if (at !== "id") {
        visit({ shape, name, path: at, links: NOTHING, around });
      }
    }
  };

  const entity = view.getEntity(schema);
  const { shape } = entity;

  view.meet(entity);
  visit({ shape, name: "", path: "", links: NOTHING, around: [] });

  return [...found.values()];
};
