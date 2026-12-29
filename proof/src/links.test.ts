import { about, Faux, FauxError } from "@priemskiyyy/faux";
import type { Scene } from "@priemskiyyy/faux";
import { effect } from "@priemskiyyy/faux-effect";
import { zod } from "@priemskiyyy/faux-zod";
import { Option, Redacted, Schema } from "effect";
import * as shop from "src/sample/shop";
import { describe, expect, test } from "vitest";
import { z } from "zod/v4";

const { Customer, Order, Review } = shop;

const listIds = ({ made }: Scene) =>
  made
    .all()
    .map(
      ({ name, value }) =>
        `${name} ${z.looseObject({ id: z.string() }).parse(value).id}`,
    );

const explain = (from: object, schema: z.ZodType) =>
  new Faux({ read: zod(), from })
    .explain(schema)
    .map(({ field, to }) => [field, to]);

describe("explain", () => {
  test("says that nobody can know whose a uuid is, also in a field that is not called like an id", () => {
    const Id = z.uuid();
    const Team = z.object({ id: Id, name: z.string() });
    const Player = z.object({ id: Id, captain: Id, boughtFrom: Id });
    const from = { Team, Player };

    const because =
      "team and player have this id. Say whose id it is with about";

    expect(new Faux({ read: zod(), from }).explain(Player)).toEqual([
      { field: "captain", to: null, because },
      { field: "boughtFrom", to: null, because },
    ]);
  });

  test("says where each field leads, and why", () => {
    expect(new Faux({ read: zod(), from: shop }).explain(Review)).toEqual([
      {
        field: "author",
        to: "customer",
        because: "its id is the id of customer",
      },
      { field: "order", to: "order", because: "its id is the id of order" },
      {
        field: "helpful[]",
        to: "customer",
        because: "it is the id of customer",
      },
      {
        field: "pinnedBy.customerId",
        to: "customer",
        because: "it is the id of customer",
      },
    ]);
  });

  test("names what about said, and what is only a text", () => {
    const Note = z.object({
      id: z.string(),
      customerId: z.string(),
      orderId: z.string(),
    });

    const faux = new Faux({
      read: zod(),
      from: { ...shop, Note },
      about: [about(Note, { links: { customerId: Customer } })],
    });

    expect(faux.explain(Note)).toEqual([
      {
        field: "customerId",
        to: "customer",
        because: "you said so with about",
      },
      {
        field: "orderId",
        to: null,
        because: "a plain text. Say whose id it is with about",
      },
    ]);
  });

  test("a key and what stands there are two, and a key by id goes by who stands there", () => {
    const Id = z.string();
    const Customer = z.object({ id: Id, name: z.string() });
    const Team = z.object({ id: Id, title: z.string() });

    const Note = z.object({
      id: z.string(),
      customerIds: z.map(z.string(), Id),
      byName: z.map(Id, Customer),
      scoresByTeamId: z.record(Id, z.number()),
      pair: z.tuple([z.number(), Customer]),
    });

    const faux = new Faux({ read: zod(), from: { Customer, Team, Note } });
    const [name, ...others] = faux.explain(Note);

    expect(name).toEqual({
      field: "customerIds[key]",
      to: null,
      because: "a plain text. Use the id schema of its owner here",
    });

    expect(others).toEqual([
      {
        field: "customerIds[]",
        to: "customer",
        because: "it is named after customer",
      },
      {
        field: "byName[key]",
        to: "customer",
        because: "it is the id of who stands there",
      },
      {
        field: "byName[]",
        to: "customer",
        because: "it is the schema of customer",
      },
      {
        field: "scoresByTeamId[key]",
        to: "team",
        because: "it is named after team",
      },
      {
        field: "pair[]",
        to: "customer",
        because: "it is the schema of customer",
      },
    ]);

    const { make, made } = faux.scene();
    const { byName, scoresByTeamId } = make(Note);

    for (const [key, one] of byName) {
      expect(one.id).toBe(key);
    }

    expect(made(Team).map(({ id }) => id)).toEqual(Object.keys(scoresByTeamId));
  });

  test("ends for schemas that hold each other in many ways", () => {
    const Json: z.ZodType = z.lazy(() =>
      z.union([
        z.string(),
        z.array(Json),
        z.object({ a: Json, b: Json, c: Json, d: Json }),
        z.object({ left: Json, right: Json, both: z.array(Json) }),
      ]),
    );

    const Doc = z.object({ id: z.string(), body: Json });

    expect(explain({ Json, Doc }, Doc)).toEqual([]);
  });
});

describe("whose an id is", () => {
  test("a brand or a name of its own: whatever the field is called", () => {
    const UserId = z.string();
    const User = z.object({ id: UserId });
    const Note = z.object({ id: z.string(), author: UserId, seenBy: UserId });

    expect(explain({ UserId, User, Note }, Note)).toEqual([
      ["author", "user"],
      ["seenBy", "user"],
    ]);
  });

  test("one id schema for everything: the name of the field says it", () => {
    const Id = z.uuid();
    const User = z.object({ id: Id, teamId: Id });
    const Team = z.object({ id: Id, leadUserId: Id.nullable() });

    const Note = z.object({
      id: Id,
      userId: Id,
      teamIds: z.array(Id),
      team: z.object({ id: Id }),
      author: z.object({ id: Id }),
      otherId: Id,
    });

    for (const from of [
      { User, Team, Note },
      { Id, User, Team, Note },
    ]) {
      expect(explain(from, Note)).toEqual([
        ["userId", "user"],
        ["teamIds[]", "team"],
        ["team", "team"],
        ["author.id", null],
        ["otherId", null],
      ]);

      const scene = new Faux({ read: zod(), from }).scene();
      const note = scene.make(Note);

      expect(listIds(scene)).toEqual(
        expect.arrayContaining([
          `user ${note.userId}`,
          `team ${note.team.id}`,
          ...note.teamIds.map((id) => `team ${id}`),
        ]),
      );
    }
  });

  test("the id schema of one kind that is a title too: only a field that is named after it", () => {
    const Text = z.string();
    const Tag = z.object({ id: Text, title: Text });

    const Post = z.object({
      id: z.string(),
      title: Text,
      tagId: Text,
      note: Text.optional(),
    });

    const faux = new Faux({ read: zod(), from: { Tag, Post } });
    const scene = faux.scene();
    const post = scene.make(Post);

    expect(post.title).toBe("title 1");
    expect(scene.made(Tag).map(({ id }) => id)).toEqual([post.tagId]);
    expect(faux.explain(Post).map(({ field }) => field)).toEqual(["tagId"]);
  });

  test("a name in front does not hide it, and the whole name counts", () => {
    const Id = z.uuid();
    const Team = z.object({ id: Id });
    const SubTeam = z.object({ id: Id });

    const Note = z.object({
      id: Id,
      teamId: Id,
      subTeamId: Id,
      oldTeamId: Id,
      oldSubTeamId: Id,
    });

    // In both orders, because the first one that fits is not always the right one.
    for (const from of [
      { Team, SubTeam, Note },
      { SubTeam, Team, Note },
    ]) {
      expect(explain(from, Note)).toEqual([
        ["teamId", "team"],
        ["subTeamId", "subTeam"],
        ["oldTeamId", "team"],
        ["oldSubTeamId", "subTeam"],
      ]);
    }
  });

  test("the plain id schema of one kind is a text in a schema that nobody exported", () => {
    const Text = z.string();
    const Tag = z.object({ id: Text });
    const Local = z.object({ id: z.string(), title: Text, tagId: Text });

    expect(explain({ Tag }, Local)).toEqual([["tagId", "tag"]]);
  });

  test("of many that share one, the reason names three", () => {
    const Id = z.uuid();
    const Node = z.object({ id: Id });

    const from = Object.fromEntries(
      ["Ask", "Send", "Wait", "Stop", "Tag"].map((name) => [
        name,
        Node.extend({}),
      ]),
    );

    const Edge = z.object({ id: z.string(), nextId: Id });

    expect(
      new Faux({ read: zod(), from: { ...from, Edge } }).explain(Edge),
    ).toEqual([
      {
        field: "nextId",
        to: null,
        because:
          "ask, send, wait and 2 others have this id. Say whose id it is with about",
      },
    ]);
  });

  test("nobody guesses for an id that is not named after the only one, where the same schema is a title too", () => {
    const Text = z.string();
    const Tag = z.object({ id: Text, title: Text });
    const Note = z.object({ id: z.string(), otherId: Text });

    expect(
      new Faux({ read: zod(), from: { Tag, Note } }).explain(Note),
    ).toEqual([
      {
        field: "otherId",
        to: null,
        because:
          "tag has the same id schema, and so have other things. Say whose id it is with about",
      },
    ]);
  });

  test("a description does not change whose it is", () => {
    const CustomerId = z.string();
    const Customer = z.object({ id: CustomerId });

    const Note = z.object({
      id: z.string(),
      from: CustomerId.describe("who wrote it"),
      about: CustomerId.meta({ title: "Who it is about" }),
      stricter: CustomerId.min(3),
    });

    expect(explain({ CustomerId, Customer, Note }, Note)).toEqual([
      ["from", "customer"],
      ["about", "customer"],
    ]);
  });

  test("a whole one with a description is still a real one", () => {
    const Note = z.object({ id: z.string(), by: Customer.describe("Who") });
    const { make, made } = new Faux({ read: zod(), from: shop }).scene();

    expect([make(Note).by]).toEqual(made(Customer));
  });

  test("several have the same one: it belongs to the one it is named after, and nobody is made twice", () => {
    const DocumentId = z.string();
    const Document = z.object({ id: DocumentId, title: z.string() });
    const DocumentWithText = Document.extend({ text: z.string() });
    const Comment = z.object({ id: z.string(), documentId: DocumentId });

    const { make, made } = new Faux({
      read: zod(),
      from: { DocumentWithText, DocumentId, Document, Comment },
    }).scene();

    make(DocumentWithText);

    expect(made.all()).toHaveLength(1);
    expect(made(Document)).toHaveLength(0);
    expect(make(Comment).documentId).toBe(made(Document)[0]?.id);
  });

  test("a uuid that several share leads to the one its field is named after, also without id in the name", () => {
    const Uuid = z.uuid();
    const Company = z.object({ id: Uuid, name: z.string() });
    const Team = z.object({ id: Uuid, name: z.string() });

    const Order = z.object({
      id: z.string(),
      mainTeam: Uuid,
      teams: z.array(Uuid).min(1),
      companies: z.array(Uuid).min(1),
      parent: Uuid,
    });

    const faux = new Faux({ read: zod(), from: { Company, Team, Order } });

    expect(faux.explain(Order).map(({ field, to }) => [field, to])).toEqual([
      ["mainTeam", "team"],
      ["teams[]", "team"],
      ["companies[]", "company"],
      ["parent", null],
    ]);

    const { make, made } = faux.scene();
    const order = make(Order);

    expect(made(Team).map(({ id }) => id)).toEqual(
      expect.arrayContaining([order.mainTeam, ...order.teams]),
    );

    expect(made(Company).map(({ id }) => id)).toEqual(order.companies);
  });

  test("a text that several share may be a name, so there nobody guesses", () => {
    const Text = z.string();
    const Company = z.object({ id: Text, name: Text });
    const Order = z.object({ id: z.string(), company: Text });
    const faux = new Faux({ read: zod(), from: { Company, Order } });

    expect(faux.explain(Order)).toEqual([]);
  });

  test("unclear names those who share one", () => {
    const Id = z.string();
    const Draft = z.object({ id: Id });
    const Post = z.object({ id: Id, title: z.string() });
    const Comment = z.object({ id: z.string(), parentId: Id, postId: Id });
    const faux = new Faux({ read: zod(), from: { Draft, Post, Comment } });

    expect(faux.unclear).toEqual([["draft", "post"]]);

    expect(faux.explain(Comment)).toEqual([
      {
        field: "parentId",
        to: null,
        because: "draft and post have this id. Say whose id it is with about",
      },
      { field: "postId", to: "post", because: "it is named after post" },
    ]);

    expect(new Faux({ read: zod(), from: shop }).unclear).toEqual([]);
  });
});

describe("what never ends", () => {
  test("two that need each other: every id leads to somebody, also where it may not be empty", () => {
    const TeamId = z.string();
    const UserId = z.string();

    const Team = z.object({
      id: TeamId,
      lead: z.object({ id: UserId }),
      deputy: z.object({ id: UserId }).nullable(),
      founderId: UserId.optional(),
      members: z.array(UserId),
    });

    const User = z.object({ id: UserId, teamId: TeamId });

    const faux = new Faux({
      read: zod(),
      from: { TeamId, UserId, Team, User },
    });

    for (let seed = 0; seed < 30; seed += 1) {
      const scene = faux.scene({ seed });
      const user = scene.make(User);
      const [team] = scene.made(Team);

      expect(scene.made(User)).toEqual([user]);

      expect(team).toEqual({
        id: user.teamId,
        lead: { id: user.id },
        deputy: null,
        members: [],
      });
    }
  });

  test("two that need each other: what each says of the other is true", () => {
    const TeamId = z.string().brand("TeamId");
    const UserId = z.string().brand("UserId");
    const Member = z.object({ id: UserId, name: z.string() });
    const Own = z.object({ id: TeamId, title: z.string(), size: z.number() });
    const Team = Own.extend({ lead: Member, name: z.string() });
    const User = Member.extend({ team: Own, teamId: TeamId });

    const check = ({ made }: Scene) => {
      const says = made(Team).map(({ id, title, size, lead }) => ({
        ...lead,
        team: { id, title, size },
        teamId: id,
      }));

      expect(says).toHaveLength(1);
      expect(made(User)).toEqual(says);
    };

    for (let seed = 0; seed < 20; seed += 1) {
      const options = { read: zod(), from: { TeamId, UserId, Team, User } };
      const plain = new Faux(options);

      const changed = new Faux({
        ...options,
        about: [
          about(Team, {
            fields: {
              title: ({ lead }) => `The team of ${lead.name}`,
              id: ({ size }) => TeamId.parse(`team/${size}`),
            },
          }),
        ],
      });

      for (const faux of [plain, changed]) {
        const scenes = Array.from({ length: 5 }, () => faux.scene({ seed }));
        const [first, second, third, fourth, fifth] = scenes;

        first?.make(Team);
        second?.make(User);
        third?.make(User, { name: "Ada" });
        fourth?.make.largest(Team, { size: 7 });
        fifth?.make(Team, { size: 5 }, () => ({ size: 6 }));
        scenes.forEach(check);
      }
    }
  });

  test("a tree has no parent, and one that needs one is its own", () => {
    const FolderId = z.string();
    const Folder = z.object({ id: FolderId, parentId: FolderId.nullable() });
    const RootId = z.string();
    const Root = z.object({ id: RootId, parentId: RootId });

    const faux = new Faux({
      read: zod(),
      from: { FolderId, Folder, RootId, Root },
    });

    for (let seed = 0; seed < 30; seed += 1) {
      const { make } = faux.scene({ seed });

      expect(make(Folder).parentId).toBeNull();
      expect(make(Root)).toEqual({ id: "root-1", parentId: "root-1" });
    }
  });

  test("a tree that holds itself ends, and what you ask for is real", () => {
    const Category = z.object({
      id: z.string(),
      name: z.string(),
      get children() {
        return z.array(Category);
      },
    });

    const { make, made } = new Faux({
      read: zod(),
      from: { Category },
    }).scene();

    expect(make(Category)).toEqual({
      id: "category-1",
      name: "category 1",
      children: [],
    });

    const books = make(Category, {
      children: [{ name: "Books", children: [{}] }, {}],
    });

    expect(books.children[0]?.children).toHaveLength(1);

    expect(
      made(Category)
        .map(({ id }) => id)
        .sort(),
    ).toEqual([
      "category-1",
      "category-2",
      "category-3",
      "category-4",
      "category-5",
    ]);
  });

  test("so does one behind z.lazy()", () => {
    type Reply = { id: string; replies: Reply[]; to: Reply | null };

    const Reply: z.ZodType<Reply> = z.object({
      id: z.string(),
      replies: z.array(z.lazy(() => Reply)),
      to: z.lazy(() => Reply).nullable(),
    });

    const faux = new Faux({ read: zod(), from: { Reply } });

    for (let seed = 0; seed < 30; seed += 1) {
      expect(faux.scene({ seed }).make(Reply)).toEqual({
        id: "reply-1",
        replies: [],
        to: null,
      });
    }
  });

  test("a part that holds itself ends", () => {
    const Box = z.object({
      text: z.string(),
      get inside() {
        return Box.nullable();
      },
    });

    const faux = new Faux({ read: zod(), from: { Box } });

    for (let seed = 0; seed < 30; seed += 1) {
      const { make } = faux.scene({ seed });

      for (const box of [make(Box), make.smallest(Box), make.largest(Box)]) {
        expect(Box.safeParse(box).success).toBe(true);
      }

      expect(
        make(Box, { inside: { inside: {} } }).inside?.inside,
      ).not.toBeNull();
    }
  });

  test("one that holds itself without an end says so", () => {
    const Endless = z.object({
      get inside() {
        return Endless;
      },
    });

    expect(() => new Faux({ read: zod() }).scene().make(Endless)).toThrow(
      "one.inside.inside.inside… holds itself without an end",
    );
  });

  test("a value that holds itself goes through where anything goes, and is a mistake elsewhere", () => {
    const Page = z.object({
      id: z.string(),
      meta: z.any(),
      get next() {
        return Page.optional();
      },
    });

    type Page = z.output<typeof Page>;

    const self: Page = { id: "one", meta: 1 };

    self.next = self;

    const { make } = new Faux({ read: zod(), from: { Page } }).scene();
    const toMake = () => make(Page, self);

    expect(make(Page, { meta: self }).meta).toBe(self);
    expect(toMake).toThrow(expect.any(FauxError));
  });

  test("a chain of ten kinds has somebody at each end", () => {
    const kinds = "alpha beta gamma delta epsilon zeta eta theta iota kappa"
      .split(" ")
      .map((name) => ({ name, id: z.string() }));

    const from: Record<string, z.ZodType> = {};

    for (const [at, { name, id }] of kinds.entries()) {
      from[`${name}Id`] = id;
      from[name] = z.object({ id, next: kinds[at + 1]?.id ?? z.boolean() });
    }

    const scene = new Faux({ read: zod(), from }).scene();

    scene.make(from["alpha"] ?? z.never());

    expect(scene.made.all().map(({ name }) => name)).toEqual(
      kinds.map(({ name }) => name).reverse(),
    );
  });
});

test("two scenes never know of each other", () => {
  const Local = z.object({ id: z.string(), name: z.string() });

  const Outer = z.object({ id: z.string(), locals: z.array(Local) });
  const faux = new Faux({ read: zod(), from: { Outer } });
  const before = faux.scene().make(Outer);

  faux.scene().make(Local);
  faux.explain(Local);

  expect(faux.scene().make(Outer)).toEqual(before);
});

describe("a rule that fails at first leaves nobody behind", () => {
  const UserId = z.string();
  const User = z.object({ id: UserId });
  const Members = z.array(UserId);

  const teams = {
    "over a list": z.object({
      id: z.string(),
      members: Members.refine(({ length }) => length === 2),
    }),
    "over the whole": z
      .object({ id: z.string(), members: Members })
      .refine(({ members }) => members.length === 2),
    "so rare that a part gives up": z
      .object({ id: z.string(), members: Members, size: z.int().max(60) })
      .refine(({ size }) => size === 7),
    "over one of two states": z
      .discriminatedUnion("kind", [
        z.object({ id: z.string(), kind: z.literal("a"), members: Members }),
        z.object({ id: z.string(), kind: z.literal("b"), members: Members }),
      ])
      .refine(({ members }) => members.length === 2),
  };

  for (const [name, Team] of Object.entries(teams)) {
    test(name, () => {
      const faux = new Faux({ read: zod(), from: { UserId, User, Team } });

      for (let seed = 0; seed < 20; seed += 1) {
        const { make, made } = faux.scene({ seed });
        const { members } = make(Team);

        expect(made(User).map(({ id }) => id)).toEqual(members);
      }
    });
  }
});

test("a rule of a state leaves no id of nobody, where only about says whose it is", () => {
  const Customer = z.object({ id: z.nanoid(), name: z.string() });
  const fields = { customerId: z.string(), min: z.int(), max: z.int() };

  const Contact = z.discriminatedUnion("kind", [
    z
      .object({ kind: z.literal("mail"), ...fields })
      .refine(({ min, max }) => min < max),
    z
      .object({ kind: z.literal("call"), ...fields })
      .refine(({ min, max }) => min < max),
  ]);

  const Visit = z.object({ id: z.string(), contact: Contact });

  const faux = new Faux({
    read: zod(),
    from: { Customer, Contact, Visit },
    about: [about(Contact, { links: { customerId: Customer } })],
  });

  for (let seed = 0; seed < 60; seed += 1) {
    const { make, made } = faux.scene({ seed });
    const wanted = [make(Contact), make(Visit).contact];
    const ids = made(Customer).map(({ id }) => id);

    expect(ids).toEqual(
      expect.arrayContaining(wanted.map(({ customerId }) => customerId)),
    );
  }
});

test("the parts of an order are not in the way of its other states", () => {
  const { make, made } = new Faux({ read: zod(), from: shop }).scene();
  const Box = z.object({ id: z.string(), order: Order });
  const { order } = make(Box, { order: { status: "PAID" } });

  expect(order).toHaveProperty("receipt");
  expect(made(Order)).toEqual([order]);
});

test("everybody in a circle of four is there, whoever is made first", () => {
  const CustomerId = z.string();
  const StoreId = z.string();
  const ShelfId = z.string();
  const TipId = z.string();

  const Customer = z.object({ id: CustomerId, store: StoreId });
  const Store = z.object({ id: StoreId, shelves: z.array(ShelfId) });
  const Tip = z.object({ id: TipId, by: CustomerId.optional() });
  const Shelf = z.object({ id: ShelfId, tip: Tip });
  const ids = { CustomerId, StoreId, ShelfId, TipId };

  const faux = new Faux({
    read: zod(),
    from: { ...ids, Customer, Store, Tip, Shelf },
  });

  for (let seed = 0; seed < 40; seed += 1) {
    const scene = faux.scene({ seed });
    const { make, made } = scene;

    for (const schema of [Customer, Store, Tip, Shelf]) {
      make(schema);
      make.smallest(schema);
      make.largest(schema);
    }

    const needed = [
      ...made(Customer).map(({ store }) => `store ${store}`),
      ...made(Store).flatMap(({ shelves }) =>
        shelves.map((id) => `shelf ${id}`),
      ),
      ...made(Shelf).map(({ tip }) => `tip ${tip.id}`),
      ...made(Tip).map(({ by }) => `customer ${by ?? made(Customer)[0]?.id}`),
    ];

    expect(listIds(scene)).toEqual(expect.arrayContaining(needed));
  }
});

describe("a circle through several others", () => {
  const CustomerId = z.string();
  const InvoiceId = z.string();
  const OrderId = z.string();
  const FolderId = z.string();
  const TeamId = z.string();

  test("everybody is there, also when one of them is made again", () => {
    const on = { status: z.literal("ON") };
    const off = { status: z.literal("OFF"), why: z.string() };

    // Its folder is made before it says in which state it is.
    const invoice = { id: InvoiceId, folder: FolderId };

    const Invoice = z.discriminatedUnion("status", [
      z.object({ ...invoice, ...on }),
      z.object({ ...invoice, ...off }),
    ]);

    const InvoiceRef = z.discriminatedUnion("status", [
      z.object({ id: InvoiceId, ...on }),
      z.object({ id: InvoiceId, ...off }),
    ]);

    const Order = z.object({ id: OrderId, invoice: InvoiceRef });

    const Customer = z.object({
      id: CustomerId,
      invoice: InvoiceId,
      order: OrderId,
    });

    const Folder = z.object({ id: FolderId, customer: Customer });

    const ids = { CustomerId, InvoiceId, OrderId, FolderId };
    const from = { ...ids, Invoice, Order, Customer, Folder };
    const faux = new Faux({ read: zod(), from });

    for (let seed = 0; seed < 40; seed += 1) {
      const scene = faux.scene({ seed });

      // After each of them, because the next one may bring who was missing.
      for (const schema of [Customer, Order, Folder, Invoice]) {
        scene.make(schema);

        const needed = [
          ...scene.made(Customer).map(({ order }) => `order ${order}`),
          ...scene.made(Customer).map((one) => `invoice ${one.invoice}`),
          ...scene.made(Invoice).map(({ folder }) => `folder ${folder}`),
        ];

        expect(listIds(scene)).toEqual(expect.arrayContaining(needed));
      }
    }
  });

  test("two parts of the same one say the same of it", () => {
    const TeamRef = z.object({ id: TeamId, name: z.string() });

    const Customer = z.object({
      id: CustomerId,
      order: OrderId,
      team: TeamRef.nullable(),
    });

    const Order = z.object({ id: OrderId, customer: Customer });
    const Team = TeamRef.extend({ customer: Customer });
    const from = { CustomerId, OrderId, TeamId, Customer, Order, Team };
    const faux = new Faux({ read: zod(), from });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make(Customer);

      for (const { customer } of [...made(Order), ...made(Team)]) {
        expect(made(Customer)).toContainEqual(customer);
      }
    }
  });
});

test("what a try said of somebody is forgotten when it fails", () => {
  const CustomerId = z.string();
  const OrderId = z.string();

  const toPart = (kind: "NEW" | "OLD") =>
    z.object({ id: CustomerId, kind: z.literal(kind) });

  const order = { id: OrderId, note: z.string() };

  const Order = z.union([
    z.object({
      ...order,
      customer: toPart("OLD"),
      code: z.string().refine(() => false),
    }),
    z.object({ ...order, customer: toPart("NEW") }),
  ]);

  const Customer = z.object({
    id: CustomerId,
    order: z.object(order),
    // After the order, so that it is open while the order is made.
    kind: z.enum(["NEW", "OLD"]),
  });

  const from = { CustomerId, OrderId, Order, Customer };
  const faux = new Faux({ read: zod(), from });

  for (let seed = 0; seed < 40; seed += 1) {
    const { make, made } = faux.scene({ seed });
    const customer = make(Customer);

    expect(made(Customer)).toEqual([customer]);
  }
});

describe("two places for the same one, and only the second needs a name", () => {
  const CustomerId = z.string();
  const OrderId = z.string();
  const Named = z.object({ id: CustomerId, name: z.string() });
  const Unnamed = Named.extend({ name: z.string().nullable() });
  const Order = z.object({ id: OrderId, by: Unnamed, for: Named });
  const Customer = Unnamed.extend({ order: Order });
  const from = { CustomerId, OrderId, Order, Customer };
  const faux = new Faux({ read: zod(), from });
  const both = { by: { id: "one" }, for: { id: "one" } };

  test("both say the same of it", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });

      make(Order, both);

      const one = made(Customer).find(({ id }) => id === "one");

      for (const order of made(Order)) {
        expect(order.by).toEqual(order.for);
        expect(one).toMatchObject(order.for);
      }
    }
  });

  test("also inside of itself", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { name, order } = make(Customer, { id: "one", order: both });

      expect(order).toMatchObject({ by: { name }, for: { name } });
      expect(made(Order)).toEqual([order]);
    }
  });
});

test("whoever holds a part of themselves in a circle of five is one and the same", () => {
  const TeamId = z.string().brand("TeamId");
  const FolderId = z.string().brand("FolderId");
  const TicketId = z.string().brand("TicketId");
  const InvoiceId = z.string().brand("InvoiceId");
  const PlaceId = z.string().brand("PlaceId");

  const toStates = <Fields extends z.ZodRawShape>(fields: Fields) =>
    z.discriminatedUnion("status", [
      z.object({
        ...fields,
        status: z.literal("ON"),
        light: z.literal("GREEN"),
      }),
      z.object({
        ...fields,
        status: z.literal("OFF"),
        light: z.literal("RED"),
      }),
    ]);

  const status = z.enum(["ON", "OFF"]);
  const light = z.enum(["RED", "GREEN"]);

  const Invoice = toStates({
    id: InvoiceId,
    invoice: z.object({ id: InvoiceId, status, light }),
    placeIds: z.array(PlaceId).max(3),
  });

  const Ticket = z.object({ id: TicketId, invoiceId: InvoiceId });
  const Folder = z.object({ id: FolderId, ticketId: TicketId });
  const Team = toStates({ id: TeamId, folder: z.object({ id: FolderId }) });

  const Place = z.object({
    id: PlaceId,
    team: z.object({ id: TeamId, status, light }),
    invoice: Invoice,
  });

  const ids = { TeamId, FolderId, TicketId, InvoiceId, PlaceId };
  const from = { ...ids, Invoice, Ticket, Folder, Team, Place };
  const faux = new Faux({ read: zod(), from });

  for (let seed = 0; seed < 40; seed += 1) {
    const { make, made } = faux.scene({ seed });

    make(Team);

    for (const { invoice, team } of made(Place)) {
      expect(made(Invoice)).toContainEqual(invoice);
      expect(made(Team)).toContainEqual(expect.objectContaining(team));
    }

    for (const { invoice } of made(Invoice)) {
      expect(made(Invoice)).toContainEqual(expect.objectContaining(invoice));
    }
  }
});

test("a rule in a circle is met, also in the smallest and the largest", () => {
  const ProductId = z.string().brand("ProductId");
  const OrderId = z.string().brand("OrderId");
  const price = z.int().min(0).max(100);

  const products = [OrderId.nullable(), OrderId.optional()].flatMap(
    (orderId) => {
      const Plain = z.object({ id: ProductId, orderId, price, cost: price });

      const States = z.discriminatedUnion("status", [
        Plain.extend({ status: z.literal("NEW") }),
        Plain.extend({ status: z.literal("OLD"), reason: z.string() }),
      ]);

      return [
        Plain.refine((one) => one.price > one.cost),
        States.refine((one) => one.price > one.cost),
      ];
    },
  );

  const pairs = products.flatMap((Product) => [
    { Product, Order: z.object({ id: OrderId, product: Product }) },
    {
      Product,
      Order: z.object({
        id: OrderId,
        products: z.array(Product).min(1).max(3),
      }),
    },
  ]);

  for (const { Product, Order } of pairs) {
    const from = { ProductId, OrderId, Product, Order };
    const faux = new Faux({ read: zod(), from });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = faux.scene({ seed });

      const all = [
        make(Product),
        make.smallest(Product),
        make.largest(Product),
      ];

      expect(made(Product)).toEqual(expect.arrayContaining(all));
    }
  }
});

test("what only one state has is in nobody of another one, also in a circle", () => {
  const CustomerId = z.string().brand("CustomerId");
  const ProductId = z.string().brand("ProductId");
  const OrderId = z.string().brand("OrderId");
  const tags = z.array(z.string());
  const Member = z.object({ id: CustomerId, orderId: OrderId.nullable() });

  const Customer = z.discriminatedUnion("status", [
    Member.extend({ status: z.literal("NEW"), tags }),
    Member.extend({ status: z.literal("OLD") }),
  ]);

  const Product = z.object({
    id: ProductId,
    customers: z.array(Member.extend({ tags })).min(1).max(3),
  });

  const Order = z
    .object({
      id: OrderId,
      firstProductId: ProductId,
      customer: Customer,
      product: Product,
    })
    .refine(({ firstProductId, product }) => firstProductId !== product.id);

  const from = { CustomerId, ProductId, OrderId, Customer, Product, Order };
  const faux = new Faux({ read: zod(), from });

  for (let seed = 0; seed < 40; seed += 1) {
    const { make, made } = faux.scene({ seed });

    make(Product);

    const products = [
      ...made(Product),
      ...made(Order).map((one) => one.product),
    ];

    for (const customer of products.flatMap(({ customers }) => customers)) {
      expect(made(Customer)).toContainEqual({ ...customer, status: "NEW" });
    }
  }
});

test("what a part has alone is the same wherever that part is shown", () => {
  const CustomerId = z.string().brand("CustomerId");
  const ProductId = z.string().brand("ProductId");
  const TeamId = z.string().brand("TeamId");

  const Customer = z.object({ id: CustomerId, teamId: TeamId.nullable() });

  // How much they bought is known to the product alone.
  const customers = z.array(z.object({ id: CustomerId, bought: z.int() }));

  const Product = z.object({
    id: ProductId,
    customerId: CustomerId,
    customers,
  });

  const Team = z.object({
    id: TeamId,
    product: z.object({ id: ProductId, customers }),
  });

  const from = { CustomerId, ProductId, TeamId, Customer, Product, Team };
  const faux = new Faux({ read: zod(), from });

  for (let seed = 0; seed < 40; seed += 1) {
    const { make, made } = faux.scene({ seed });

    make(Product);

    for (const { product } of made(Team)) {
      expect(made(Product)).toContainEqual(expect.objectContaining(product));
    }
  }
});

describe("a kind that needs one of its own in a certain state", () => {
  const EmployeeId = z.string();

  const Employee = z.object({
    id: EmployeeId,
    role: z.enum(["BOSS", "WORKER"]),
    manager: z.object({ id: EmployeeId, role: z.literal("BOSS") }),
  });

  const read = zod();
  const faux = new Faux({ read, from: { EmployeeId, Employee } });

  test("ends with one that is like that", () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = faux.scene({ seed });
      const { manager } = make(Employee, { role: "WORKER" });

      expect(manager.role).toBe("BOSS");
      expect(make(Employee).manager.role).toBe("BOSS");

      expect(made(Employee)).toContainEqual(expect.objectContaining(manager));
    }
  });

  test("and with one like that when it is in a circle, too", () => {
    const CustomerId = z.string();
    const ProductId = z.string();
    const OrderId = z.string();
    const Named = z.object({ id: OrderId, name: z.enum(["A", "B"]) });

    const Order = z.object({
      id: OrderId,
      name: z.enum(["A", "B"]).optional(),
      parent: Named,
      customer: z.object({ id: CustomerId, note: z.string() }).nullable(),
    });

    const Product = z.object({ id: ProductId, order: Order });

    const Customer = z.object({
      id: CustomerId,
      note: z.string(),
      product: ProductId,
    });

    const from = { CustomerId, ProductId, OrderId, Order, Product, Customer };
    const circle = new Faux({ read, from });

    for (let seed = 0; seed < 40; seed += 1) {
      const { make, made } = circle.scene({ seed });

      make(Order);

      const orders = made(Order);

      for (const { parent } of orders) {
        expect(orders).toContainEqual(expect.objectContaining(parent));
      }
    }
  });

  test("says so where there is no end", () => {
    const StepId = z.string();

    const Step = z
      .object({
        id: StepId,
        rank: z.int().min(0),
        next: z.object({ id: StepId, rank: z.literal(1) }),
      })
      .refine(({ rank }) => rank !== 1);

    const { make } = new Faux({ read, from: { StepId, Step } }).scene();

    expect(() => make(Step)).toThrow(expect.any(FauxError));
  });
});

describe("an id and the part next to it that is named alike are the same one", () => {
  const PersonId = z.string();
  const Person = z.object({ id: PersonId, name: z.string().nullable() });
  const Named = Person.extend({ name: z.string() });

  const Order = z.object({
    id: z.string(),
    personId: PersonId,
    person: Named,
  });

  const Transfer = z.object({
    id: z.string(),
    fromPersonId: PersonId,
    toPersonId: PersonId,
    fromPerson: Named,
    toPerson: Named,
  });

  const Message = z.object({
    id: z.string(),
    senderId: PersonId,
    readerId: PersonId,
    reader: Named,
  });

  const people = new Faux({
    read: zod(),
    from: { PersonId, Person, Order, Transfer, Message },
  });

  const makeTwo = () => {
    const scene = people.scene();
    const ada = scene.make(Person, { name: "Ada" });
    const bob = scene.make(Person, { name: "Bob" });

    return { ...scene, ada, bob };
  };

  test("where only the ids are said", () => {
    const { make, ada, bob } = makeTwo();

    expect(
      make(Transfer, { fromPersonId: ada.id, toPersonId: bob.id }),
    ).toMatchObject({ fromPerson: ada, toPerson: bob });
  });

  test("where only the parts are said", () => {
    const { make, ada, bob } = makeTwo();

    expect(
      make(Transfer, { fromPerson: { id: ada.id }, toPerson: { id: bob.id } }),
    ).toMatchObject({ fromPersonId: ada.id, toPersonId: bob.id });
  });

  test("where one of them has the id, and the other one a name", () => {
    const { make, made, bob } = makeTwo();

    const order = make(Order, {
      personId: bob.id,
      person: { name: "Bobby" },
    });

    expect(order.person).toEqual({ id: bob.id, name: "Bobby" });
    expect(made(Person)).toHaveLength(2);
  });

  test("where the one who is said has no name yet, and nobody said so", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = people.scene({ seed });
      const { id } = make(Person);
      const order = make(Order, { personId: id });

      expect(order.person.id).toBe(id);
      expect(made(Person)).toEqual([order.person]);
    }
  });

  test("where the part asks for more than they happen to have", () => {
    const Rated = z.object({ id: PersonId, rating: z.int().min(1).max(5) });
    const Good = Rated.extend({ rating: z.int().min(4).max(5) });

    const Visit = z.object({
      id: z.string(),
      personId: PersonId,
      person: Good,
    });

    const guests = new Faux({
      read: zod(),
      from: { PersonId, Person: Rated, Visit },
    });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = guests.scene({ seed });
      const { id } = make(Rated);
      const visit = make(Visit, { personId: id });

      expect(visit.person.id).toBe(id);
      expect(made(Rated)).toEqual([visit.person]);
    }
  });

  test("where nothing makes them like that, it is a part of somebody else", () => {
    const Rated = z.object({
      id: PersonId,
      level: z.int().min(1).max(5),
      rating: z.int(),
    });

    const Good = z.object({ id: PersonId, rating: z.int().min(4).max(5) });

    const Visit = z.object({
      id: z.string(),
      personId: PersonId,
      person: Good,
    });

    const guests = new Faux({
      read: zod(),
      from: {
        PersonId,
        Person: Rated,
        Visit,
      },
      about: [about(Rated, { fields: { rating: ({ level }) => level } })],
    });

    const { make, made } = guests.scene();
    const low = make(Rated, { level: 1 });
    const visit = make(Visit, { personId: low.id });

    expect(visit.personId).toBe(low.id);
    expect(visit.person.id).not.toBe(low.id);
    expect(made(Rated)[0]).toEqual({ ...low, rating: 1 });
    expect(made(Rated)[1]).toMatchObject(visit.person);
  });

  test("unless a rule asks for two", () => {
    const Deal = Order.refine(({ personId, person }) => personId !== person.id);

    const { make, made } = new Faux({
      read: zod(),
      from: { PersonId, Person, Deal },
    }).scene();

    const ada = make(Person, { name: "Ada" });
    const deals = [make(Deal), make(Deal, { personId: ada.id })];
    const ids = made(Person).map(({ id }) => id);

    for (const { personId, person } of deals) {
      expect(person.id).not.toBe(personId);
      expect(ids).toEqual(expect.arrayContaining([personId, person.id]));
    }

    expect(deals[1]?.personId).toBe(ada.id);
  });

  test("each on their own in a list", () => {
    const { make, ada, bob } = makeTwo();
    const Game = z.object({ id: z.string(), seats: z.array(Order) });

    expect(
      make(Game, { seats: [{ personId: ada.id }, { personId: bob.id }] }).seats,
    ).toMatchObject([{ person: ada }, { person: bob }]);
  });

  test("when another one is said later, by id or as a part", () => {
    const { make, ada, bob } = makeTwo();
    const order = make(Order, { personId: ada.id });

    expect(make(Order, order, { personId: bob.id })).toEqual({
      ...order,
      personId: bob.id,
      person: bob,
    });

    expect(make(Order, order, { person: { id: bob.id } })).toEqual({
      ...order,
      personId: bob.id,
      person: bob,
    });
  });

  describe("when the one who was there has no name any more, whatever is around the id", () => {
    const ZodId = z.string();
    const EffectId = Schema.String.pipe(Schema.brand("GuestId"));

    const ZodGuest = z.object({ id: ZodId, name: z.string().nullable() });

    const EffectGuest = Schema.Struct({
      id: EffectId,
      name: Schema.NullOr(Schema.String),
    });

    const withZod = Object.entries({
      nothing: ZodId,
      optional: ZodId.optional(),
      nullable: ZodId.nullable(),
      nullish: ZodId.nullish(),
      default: ZodId.default("guest-0"),
      prefault: ZodId.prefault("guest-0"),
      catch: ZodId.catch("guest-0"),
      readonly: ZodId.readonly(),
      brand: ZodId.brand("GuestId"),
      lazy: z.lazy(() => ZodId),
      pipe: ZodId.pipe(ZodId),
    }).map(([name, guestId]) => {
      const guest = ZodGuest.extend({ name: z.string() });
      const Visit = z.object({ id: z.string(), guestId, guest });
      const from = { ZodId, Guest: ZodGuest, Visit };

      return {
        name: `Zod, ${name}`,
        Guest: ZodGuest,
        Visit,
        faux: new Faux({ read: zod(), from }),
      };
    });

    const withEffect = Object.entries({
      nothing: EffectId,
      optional: Schema.optional(EffectId),
      optionalKey: Schema.optionalKey(EffectId),
      mutableKey: Schema.mutableKey(EffectId),
      NullOr: Schema.NullOr(EffectId),
      UndefinedOr: Schema.UndefinedOr(EffectId),
      NullishOr: Schema.NullishOr(EffectId),
      Option: Schema.Option(EffectId),
      OptionFromNullOr: Schema.OptionFromNullOr(EffectId),
      "Option in an Option": Schema.Option(Schema.Option(EffectId)),
      Redacted: Schema.Redacted(EffectId),
    }).map(([name, guestId]) => {
      const guest = Schema.Struct({ id: EffectId, name: Schema.String });
      const Visit = Schema.Struct({ id: Schema.String, guestId, guest });
      const from = { EffectId, Guest: EffectGuest, Visit };

      return {
        name: `Effect, ${name}`,
        Guest: EffectGuest,
        Visit,
        faux: new Faux({ read: effect(), from }),
      };
    });

    /** What is in there, or nothing where it is empty. */
    const open = (id: unknown): unknown => {
      if (Option.isOption(id)) {
        return open(Option.getOrUndefined(id));
      }

      return (Redacted.isRedacted(id) ? Redacted.value(id) : id) ?? undefined;
    };

    test.each([...withZod, ...withEffect])(
      "$name",
      ({ faux, Guest, Visit }) => {
        const seen = new Set<unknown>();

        for (let seed = 0; seed < 20; seed += 1) {
          const { make } = faux.scene({ seed });
          const visit = make(Visit);

          make(Guest, visit.guest, { name: null });

          const { guestId, guest } = make(Visit, visit);

          expect(guest.id).not.toBe(visit.guest.id);
          expect([undefined, guest.id]).toContain(open(guestId));
          seen.add(open(guestId));
        }

        // It is there at least sometimes.
        expect([...seen]).not.toEqual([undefined]);
      },
    );
  });

  test("and whoever is named otherwise stays", () => {
    const { make, ada, bob } = makeTwo();
    const transfer = make(Transfer, { fromPersonId: ada.id });

    expect(transfer).toMatchObject({ fromPerson: ada, toPerson: ada });

    expect(make(Transfer, transfer, { toPersonId: bob.id })).toEqual({
      ...transfer,
      toPersonId: bob.id,
      toPerson: bob,
    });

    const message = make(Message, { senderId: ada.id, readerId: ada.id });

    expect(make(Message, message, { reader: { id: bob.id } })).toEqual({
      ...message,
      readerId: bob.id,
      reader: bob,
    });
  });

  test("what only the part knows is made for whoever it is", () => {
    const Seat = Named.extend({
      number: z.int().max(99),
      note: z.string().optional(),
    });

    const Show = z.object({
      id: z.string(),
      personId: PersonId,
      person: Seat,
    });

    const shows = new Faux({ read: zod(), from: { PersonId, Person, Show } });
    const notes = new Set<boolean>();

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = shows.scene({ seed });
      const bob = make(Person, { name: "Bob" });
      const show = make(Show, { person: { number: 7 } });
      const { person } = make(Show, show, { personId: bob.id });

      expect(person).toMatchObject(bob);
      expect(person.number).not.toBe(7);

      notes.add("note" in make(Show, { personId: bob.id }).person);
    }

    expect(notes).toEqual(new Set([true, false]));
  });
});

describe("where nobody stands in one of the two, nobody stands in the other one", () => {
  const UserId = z.string();
  const User = z.object({ id: UserId, name: z.string() });

  const Ticket = z.object({
    id: z.string(),
    assigneeId: UserId.nullable(),
    assignee: User.nullable(),
    reporterId: UserId.nullable(),
  });

  const Loose = z.object({
    id: z.string(),
    assigneeId: UserId.optional(),
    assignee: User.nullable(),
  });

  const Strict = z.object({
    id: z.string(),
    assigneeId: UserId,
    assignee: User.nullable(),
  });

  const desk = new Faux({
    read: zod(),
    from: { UserId, User, Ticket, Loose, Strict },
  });

  const isTogether = ({ assigneeId, assignee }: z.output<typeof Ticket>) =>
    assigneeId === (assignee?.id ?? null);

  test("in a new one, and both ways come", () => {
    const seen = new Set<boolean>();

    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = desk.scene({ seed });

      const all = [
        make(Ticket),
        make.smallest(Ticket),
        make.largest(Ticket),
        make(Ticket, { assigneeId: null }),
        make(Ticket, { assignee: null }),
        make(Ticket, { assigneeId: "user-9" }),
        make(Ticket, { assignee: { name: "Ada" } }),
      ];

      expect(all.filter((one) => !isTogether(one))).toEqual([]);
      expect(all.slice(3, 5).map(({ assignee }) => assignee)).toEqual([
        null,
        null,
      ]);
      expect(all[5]?.assignee?.id).toBe("user-9");
      expect(all[6]?.assignee?.name).toBe("Ada");
      seen.add(all[0]?.assignee === null);
    }

    expect(seen).toEqual(new Set([true, false]));
  });

  test("when somebody takes it later, and when they give it back", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = desk.scene({ seed });
      const ada = make(User, { name: "Ada" });
      const free = make(Ticket, { assignee: null });

      const before = made.all().length;
      const byId = make(Ticket, free, { assigneeId: ada.id });
      const back = make(Ticket, byId, { assignee: null });
      const byPart = make(Ticket, back, { assignee: { id: ada.id } });

      expect(byId).toEqual({ ...free, assigneeId: ada.id, assignee: ada });
      expect(back).toEqual(free);
      expect(byPart).toEqual(byId);
      expect(make(Ticket, byPart, { assigneeId: null })).toEqual(free);
      expect(made.all()).toHaveLength(before);
    }
  });

  test("an id that can only be left out is left out", () => {
    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = desk.scene({ seed });
      const { assignee, ...rest } = make(Loose, { assignee: null });

      expect(assignee).toBeNull();
      expect(rest).not.toHaveProperty("assigneeId");

      const taken = make(Loose, { assigneeId: "user-1" });

      expect(make(Loose, taken, { assignee: null })).toEqual({
        id: taken.id,
        assignee: null,
      });
    }
  });

  test("with Effect, an id that may be undefined, and options", () => {
    const Id = Schema.String.pipe(Schema.brand("MemberId"));
    const Member = Schema.Struct({ id: Id, name: Schema.String });

    const Task = Schema.Struct({
      id: Schema.String,
      memberId: Schema.optional(Id),
      member: Schema.NullOr(Member),
    });

    const Slot = Schema.Struct({
      id: Schema.String,
      memberId: Schema.Option(Id),
      member: Schema.Option(Member),
    });

    const plan = new Faux({ read: effect(), from: { Id, Member, Task, Slot } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make } = plan.scene({ seed });
      const ada = make(Member, { name: "Ada" });
      const task = make(Task, { memberId: ada.id });
      const slot = make(Slot, { memberId: Option.some(ada.id) });

      expect(task.member).toEqual(ada);
      expect(slot.member).toEqual(Option.some(ada));
      expect(make(Task, task, { member: null }).memberId).toBeUndefined();

      expect(make(Slot, slot, { member: Option.none() })).toEqual({
        ...slot,
        memberId: Option.none(),
        member: Option.none(),
      });

      expect(make(Slot, slot, { memberId: Option.none() }).member).toEqual(
        Option.none(),
      );
    }
  });

  test("where there may be a user or a team, both fields are of the same one", () => {
    const TeamId = z.string();
    const Team = z.object({ id: TeamId, title: z.string() });

    const Board = z.object({
      id: z.string(),
      ownerId: UserId.nullable().or(TeamId),
      owner: z.union([User, Team, z.null()]),
    });

    const boards = new Faux({
      read: zod(),
      from: { UserId, User, TeamId, Team, Board },
    });

    const seen = new Set<string>();

    for (let seed = 0; seed < 40; seed += 1) {
      const { make } = boards.scene({ seed });
      const team = make(Team);
      const board = make(Board);
      const given = make(Board, board, { owner: team });

      expect(board.ownerId).toBe(board.owner?.id ?? null);
      expect(given.ownerId).toBe(team.id);
      expect(make(Board, given, { owner: null }).ownerId).toBeNull();
      seen.add(board.ownerId?.split("-")[0] ?? "nobody");
    }

    expect(seen).toEqual(new Set(["user", "team", "nobody"]));
  });

  test("a word for nobody is not the id of somebody, although it is a text, too", () => {
    const Word = z.object({
      id: z.string(),
      assigneeId: UserId.or(UserId.or(z.literal("unassigned"))),
      assignee: User.nullable(),
    });

    const words = new Faux({ read: zod(), from: { UserId, User, Word } });

    for (let seed = 0; seed < 20; seed += 1) {
      const { make, made } = words.scene({ seed });
      const ada = make(User);
      const free = make(Word, { assigneeId: "unassigned" });
      const taken = make(Word, free, { assignee: ada });

      expect(free.assignee).toBeNull();
      expect(taken.assigneeId).toBe(ada.id);
      expect(make(Word, taken, { assignee: null })).toEqual(free);
      expect(make(Word, taken, { assigneeId: "unassigned" })).toEqual(free);
      expect(made(User)).toEqual([ada]);
    }
  });

  test("an id that has to be there stays", () => {
    const { make } = desk.scene();
    const strict = make(Strict, { assignee: { name: "Ada" } });

    expect(make(Strict, strict, { assignee: null })).toEqual({
      ...strict,
      assignee: null,
    });
  });

  test("unless a rule asks for it", () => {
    const Past = Ticket.refine(
      ({ assigneeId, assignee }) => assigneeId !== null && assignee === null,
    );

    const { make } = new Faux({
      read: zod(),
      from: { UserId, User, Past },
    }).scene();

    expect(isTogether(make(Past))).toBe(false);
  });
});

test("somebody who is still being made is not in an optional field either, also where it may be undefined", () => {
  const BuyerId = Schema.String.pipe(Schema.brand("BuyerId"));
  const SaleId = Schema.String.pipe(Schema.brand("SaleId"));

  const Buyer = Schema.Struct({
    id: BuyerId,
    saleId: SaleId,
    buyerId: Schema.optional(BuyerId),
  });

  const Sale = Schema.Struct({ id: SaleId, buyer: Buyer });

  const faux = new Faux({
    read: effect(),
    from: { BuyerId, SaleId, Buyer, Sale },
  });

  for (let seed = 0; seed < 20; seed += 1) {
    const { make } = faux.scene({ seed });

    expect(make.smallest(Buyer).buyerId).toBeUndefined();
  }
});
